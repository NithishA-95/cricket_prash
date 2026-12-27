const COLUMNS = ['fullName', 'mobileNumber', 'playingRole', 'battingStyle', 'bowlingStyle', 'jerseyNumber', 'jerseySize', 'registeredAt'];

const csvCell = (value) => {
  if (typeof value === 'number') return String(value);
  let text = String(value ?? '');
  // Stop spreadsheets from running a cell as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

const download = (content, type, filename) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const exportCsv = (players) => {
  const rows = [COLUMNS.join(','), ...players.map((p) => COLUMNS.map((c) => csvCell(p[c])).join(','))];
  // The leading BOM makes Excel read names in any language correctly.
  download('\uFEFF' + rows.join('\r\n'), 'text/csv;charset=utf-8', 'players.csv');
};

export const exportJson = (players) => {
  const rows = players.map((p) => Object.fromEntries(COLUMNS.map((c) => [c, p[c]])));
  download(JSON.stringify(rows, null, 2), 'application/json', 'players.json');
};
