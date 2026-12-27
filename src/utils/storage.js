// The organisers' Google Sheet script (google-sheet/Code.gs). This address can add
// registrations and report how many there are, but never returns player details.
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxLNVG1GycpegIPpVWnZgaLWrzqH9Og8eSJ9qtoNujkeWAisMqgc5xodRTHaycup8Utdw/exec';

const request = async (options) => {
  let data;
  try {
    const response = await fetch(SHEET_URL, options);
    data = await response.json();
  } catch {
    throw new Error('Could not confirm the registration. Check your connection and try again.');
  }
  if (!data.ok) throw new Error(data.message || 'Something went wrong. Please try again.');
  return data;
};

export const getPlayerCount = async () => (await request()).count;

// Sent as plain text (the default for a string body) because Apps Script can't answer
// the extra permission request browsers make before sending JSON to another site.
export const addPlayer = (player) => request({ method: 'POST', body: JSON.stringify(player) });
