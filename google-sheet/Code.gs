const HEADERS = ['Registered at', 'Full name', 'Mobile number', 'Playing role', 'Batting style', 'Bowling style', 'Jersey number', 'Jersey size', 'Photo'];
const ROLES = ['Batsman', 'Bowler', 'All-rounder', 'Wicket Keeper'];
const BATTING = ['Right Hand', 'Left Hand'];
const BOWLING = ['None', 'Right Arm Fast', 'Right Arm Medium', 'Right Arm Spin', 'Left Arm Fast', 'Left Arm Spin'];
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

// Tells the website how many players have registered. No player details are sent.
function doGet() {
  return reply({ ok: true, count: Math.max(0, playersSheet().getLastRow() - 1) });
}

// Receives one registration from the website.
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const p = JSON.parse(e.postData.contents);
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
