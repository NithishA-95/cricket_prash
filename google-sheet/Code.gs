// Choose the website's admin password here (at least 8 characters).
const ADMIN_PASSWORD = 'CHANGE-ME';

const HEADERS = ['Registered at', 'Full name', 'Mobile number', 'Playing role', 'Batting style', 'Bowling style', 'Jersey number', 'Jersey size', 'Photo'];
const TEAM_HEADERS = ['Registered at', 'Team name', 'Captain', 'Mobile number', 'Players'];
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
    if (p.action === 'deletePlayer') return isAdmin(p) ? deletePlayer(p) : signInAgain();
    if (p.action === 'deleteTeam') return isAdmin(p) ? deleteTeam(p) : signInAgain();
    if (p.action === 'team') return registerTeam(p);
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
function readRows(sheet, requiredHeading) {
  const rows = sheet.getDataRange().getValues();
  const column = {};
  rows[0].forEach((heading, i) => { column[heading] = i; });
  return rows.slice(1).map((row, i) => {
    const get = (heading) => (column[heading] === undefined ? '' : row[column[heading]]);
    get.rowNumber = i + 2;
    return get;
  }).filter((get) => get(requiredHeading) !== '');
}

function isoDate(date) {
  return date instanceof Date ? date.toISOString() : '';
}

function teamFrom(get) {
  return {
    registeredAt: isoDate(get('Registered at')),
    teamName: String(get('Team name')),
    captainName: String(get('Captain')),
    mobileNumber: String(get('Mobile number')),
    players: String(get('Players')).split('\n').filter((name) => name)
  };
}

function playerFrom(get) {
  const photo = /[-\w]{25,}/.exec(String(get('Photo')));
  return {
    registeredAt: isoDate(get('Registered at')),
    fullName: String(get('Full name')),
    mobileNumber: String(get('Mobile number')),
    playingRole: String(get('Playing role')),
    battingStyle: String(get('Batting style')),
    bowlingStyle: String(get('Bowling style')),
    jerseyNumber: String(get('Jersey number')),
    jerseySize: String(get('Jersey size')),
    photoId: photo ? photo[0] : ''
  };
}

function readTeams() {
  return readRows(teamsSheet(), 'Team name').map(teamFrom);
}

function readPlayers() {
  return readRows(playersSheet(), 'Full name').map(playerFrom);
}

function listPlayers() {
  return reply({ ok: true, players: readPlayers().reverse(), teams: readTeams().reverse(), canDelete: true });
}

function deletePlayer(p) {
  return deleteRow(playersSheet, 'Full name', playerFrom, ['registeredAt', 'fullName', 'mobileNumber', 'photoId'], p.record, (player) => {
    // The photo goes to the Drive bin, where it can be restored for 30 days.
    if (player.photoId) DriveApp.getFileById(player.photoId).setTrashed(true);
  });
}

function deleteTeam(p) {
  return deleteRow(teamsSheet, 'Team name', teamFrom, ['registeredAt', 'teamName', 'mobileNumber'], p.record, () => {});
}

// Finds the row again by its contents, because rows may have moved since the page loaded.
function deleteRow(getSheet, requiredHeading, toRecord, fields, wanted, cleanUp) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const sheet = getSheet();
    const match = readRows(sheet, requiredHeading).find((get) => {
      const record = toRecord(get);
      return wanted && fields.every((field) => record[field] === wanted[field]);
    });
    if (!match) return reply({ ok: false, message: 'This entry was changed or already deleted. Refresh the page and try again.' });
    const record = toRecord(match);
    sheet.deleteRow(match.rowNumber);
    try {
      cleanUp(record);
    } catch (error) {
      console.error(error); // for example, the photo was already deleted
    }
    return reply({ ok: true });
  } finally {
    lock.releaseLock();
  }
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

function registerTeam(p) {
  const lock = LockService.getScriptLock();
  try {
    const team = String(p.teamName || '').trim();
    const captain = String(p.captainName || '').trim();
    const mobile = String(p.mobileNumber || '');
    const players = (Array.isArray(p.players) ? p.players : []).map((name) => String(name).trim()).filter((name) => name);

    if (!team || team.length > 60) return reply({ ok: false, message: 'Please enter the team name.' });
    if (!captain || captain.length > 80) return reply({ ok: false, message: 'Please enter the captain\'s name.' });
    if (!/^[0-9]{10}$/.test(mobile)) return reply({ ok: false, message: 'Mobile number must be 10 digits.' });
    if (players.length > 20 || players.some((name) => name.length > 80)) return reply({ ok: false, message: 'Please list up to 20 players, one name per line.' });

    lock.waitLock(20000);
    if (readTeams().some((other) => other.teamName.toLowerCase() === team.toLowerCase())) {
      return reply({ ok: false, message: 'A team with this name is already registered.' });
    }
    // The leading ' keeps names and numbers as plain text.
    teamsSheet().appendRow([new Date(), "'" + team, "'" + captain, "'" + mobile, players.length ? "'" + players.join('\n') : '']);
    return reply({ ok: true });
  } catch (error) {
    console.error(error);
    return reply({ ok: false, message: 'Registration could not be saved. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

function playersSheet() {
  return openSheet('Players', HEADERS);
}

function teamsSheet() {
  return openSheet('Teams', TEAM_HEADERS);
}

function openSheet(name, headers) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(name) || book.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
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
