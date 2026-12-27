// Choose the website's admin password here (at least 8 characters).
const ADMIN_PASSWORD = 'CHANGE-ME';

const HEADERS = ['Registered at', 'Full name', 'Mobile number', 'Playing role', 'Batting style', 'Bowling style', 'Jersey number', 'Jersey size', 'Photo'];
const ROLES = ['Batsman', 'Bowler', 'All-rounder', 'Wicket Keeper'];
const BATTING = ['Right Hand', 'Left Hand'];
const BOWLING = ['None', 'Right Arm Fast', 'Right Arm Medium', 'Right Arm Spin', 'Left Arm Fast', 'Left Arm Spin'];
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

// Tells the website how many players have registered. No player details are sent.
function doGet() {
  return reply({ ok: true, count: Math.max(0, playersSheet().getLastRow() - 1) });
}

// Receives everything the website sends: registrations and admin requests.
function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    if (p.action === 'login') return login(p);
    if (p.action === 'players') return isAdmin(p) ? listPlayers() : signInAgain();
    if (p.action === 'photos') return isAdmin(p) ? listPhotos(p) : signInAgain();
    return register(p);
  } catch (error) {
    console.error(error);
    return reply({ ok: false, message: 'Something went wrong. Please try again.' });
  }
}

function login(p) {
  if (ADMIN_PASSWORD === 'CHANGE-ME' || ADMIN_PASSWORD.length < 8) {
    return reply({ ok: false, message: 'Set an admin password of at least 8 characters in the sheet script first.' });
  }
  const cache = CacheService.getScriptCache();
  const failures = Number(cache.get('failures') || 0);
  if (failures >= 20) return reply({ ok: false, message: 'Too many wrong passwords. Try again in 10 minutes.' });
  if (p.password !== ADMIN_PASSWORD) {
    cache.put('failures', String(failures + 1), 600);
    return reply({ ok: false, message: 'Wrong password.' });
  }
  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('session-' + token, 'yes', 21600); // signed in for up to 6 hours
  return reply({ ok: true, token: token });
}

function isAdmin(p) {
  return typeof p.token === 'string' && p.token.length === 72 && CacheService.getScriptCache().get('session-' + p.token) === 'yes';
}

function signInAgain() {
  return reply({ ok: false, signedOut: true, message: 'Please sign in again.' });
}

// Reads by column heading, so extra columns in the sheet are fine.
function readPlayers() {
  const rows = playersSheet().getDataRange().getValues();
  const column = {};
  rows[0].forEach((heading, i) => { column[heading] = i; });
  return rows.slice(1).filter((row) => row[column['Full name']] !== '').map((row) => {
    const get = (heading) => (column[heading] === undefined ? '' : row[column[heading]]);
    const photo = /[-\w]{25,}/.exec(String(get('Photo')));
    const date = get('Registered at');
    return {
      registeredAt: date instanceof Date ? date.toISOString() : '',
      fullName: String(get('Full name')),
      mobileNumber: String(get('Mobile number')),
      playingRole: String(get('Playing role')),
      battingStyle: String(get('Batting style')),
      bowlingStyle: String(get('Bowling style')),
      jerseyNumber: String(get('Jersey number')),
      jerseySize: String(get('Jersey size')),
      photoId: photo ? photo[0] : ''
    };
  });
}

function listPlayers() {
  return reply({ ok: true, players: readPlayers().reverse() });
}

// Sends a few photos at a time, and only ones that are listed in the sheet.
function listPhotos(p) {
  const listed = readPlayers().map((player) => player.photoId);
  const photos = {};
  (Array.isArray(p.ids) ? p.ids : []).slice(0, 8).filter((id) => id && listed.includes(id)).forEach((id) => {
    try {
      photos[id] = 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes());
    } catch (error) {
      console.error(error); // for example, the photo was deleted from Drive
    }
  });
  return reply({ ok: true, photos: photos });
}

function register(p) {
  const lock = LockService.getScriptLock();
  try {
    const name = String(p.fullName || '').trim();
    const mobile = String(p.mobileNumber || '');
    const jersey = String(p.jerseyNumber);
    const photo = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(p.photoBase64 || ''));

    if (!name || name.length > 80) return reply({ ok: false, message: 'Please enter the full name.' });
    if (!/^[0-9]{10}$/.test(mobile)) return reply({ ok: false, message: 'Mobile number must be 10 digits.' });
    if (!/^[0-9]{1,3}$/.test(jersey)) return reply({ ok: false, message: 'Jersey number must be 0 to 999.' });
    if (!ROLES.includes(p.playingRole) || !BATTING.includes(p.battingStyle) || !BOWLING.includes(p.bowlingStyle) || !SIZES.includes(p.jerseySize)) {
      return reply({ ok: false, message: 'Please check the selected options.' });
    }
    if (!photo || photo[1].length > 1000000) return reply({ ok: false, message: 'Please add a player photo.' });

    lock.waitLock(20000);
    const image = Utilities.newBlob(Utilities.base64Decode(photo[1]), 'image/jpeg', name + ' - ' + mobile + '.jpg');
    const file = photosFolder().createFile(image);
    // The leading ' keeps names and numbers as plain text.
    playersSheet().appendRow([new Date(), "'" + name, "'" + mobile, p.playingRole, p.battingStyle, p.bowlingStyle, Number(jersey), p.jerseySize, file.getUrl()]);
    return reply({ ok: true });
  } catch (error) {
    console.error(error);
    return reply({ ok: false, message: 'Registration could not be saved. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

function playersSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName('Players') || book.insertSheet('Players', 0);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function photosFolder() {
  const folders = DriveApp.getFoldersByName('GPL Player Photos');
  return folders.hasNext() ? folders.next() : DriveApp.createFolder('GPL Player Photos');
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
