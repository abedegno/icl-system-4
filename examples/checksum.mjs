// Independent reference for the checksum example and its regression tests.
const alphabet = 'ABCDEFGHJKLMNPRSTUVWXYZ';
function ebcdic(c) {
  const n = c.charCodeAt(0);
  if (c <= '9') return 240 + n - 48;
  if (c <= 'I') return 193 + n - 65;
  if (c <= 'R') return 209 + n - 74;
  return 226 + n - 83;
}

export function checkLetters(prefix) {
  if (!/^[A-Z0-9]{14}$/.test(prefix)) throw Error('Expected 14 uppercase letters or digits.');
  const sum = [...prefix].reduce((s, c, i) => s + ebcdic(c) * (15 - i), 0);
  const value = (523 - sum % 523) % 523;
  return alphabet[value % 23] + alphabet[Math.floor(value / 23)];
}
