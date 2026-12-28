// The organisers' Google Sheet script (google-sheet/Code.gs). This address can add
// registrations and report how many there are. Player details need the admin password.
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxLNVG1GycpegIPpVWnZgaLWrzqH9Og8eSJ9qtoNujkeWAisMqgc5xodRTHaycup8Utdw/exec';

const request = async (options, offlineMessage = 'Could not reach the server. Check your connection and try again.') => {
  let data;
  try {
    const response = await fetch(SHEET_URL, options);
    data = await response.json();
  } catch {
    throw new Error(offlineMessage);
  }
  if (!data.ok) {
    const error = new Error(data.message || 'Something went wrong. Please try again.');
    error.signedOut = Boolean(data.signedOut);
    throw error;
  }
  return data;
};

export const getPlayerCount = async () => (await request()).count;

// Sent as plain text (the default for a string body) because Apps Script can't answer
// the extra permission request browsers make before sending JSON to another site.
const post = (body, offlineMessage) => request({ method: 'POST', body: JSON.stringify(body) }, offlineMessage);

export const addPlayer = (player) =>
  post(player, 'Could not confirm the registration. Check your connection and try again.');

export const addTeam = (team) =>
  post({ action: 'team', ...team }, 'Could not confirm the registration. Check your connection and try again.');

// Admin. The session ends when the tab closes, or after 6 hours.
const TOKEN_KEY = 'gplAdminToken';
const token = () => sessionStorage.getItem(TOKEN_KEY);

export const isSignedIn = () => Boolean(token());
export const signOut = () => sessionStorage.removeItem(TOKEN_KEY);
export const signIn = async (password) => {
  const data = await post({ action: 'login', password });
  sessionStorage.setItem(TOKEN_KEY, data.token);
};
export const getRegistrations = async () => {
  const { players, teams = [], canDelete = false } = await post({ action: 'players', token: token() });
  return { players, teams, canDelete };
};
export const deletePlayer = (record) => post({ action: 'deletePlayer', token: token(), record });
export const deleteTeam = (record) => post({ action: 'deleteTeam', token: token(), record });
export const getPhotos = async (ids) => (await post({ action: 'photos', token: token(), ids })).photos;
