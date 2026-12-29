// Retain numbered rows and continuations, excluding headings and compiler diagnostics.
export function sourceLines(listing) {
  const rows = [];
  let next = 1;
  for (const line of listing.split('\n')) {
    const label = line.slice(0,6).trim();
    if (label === String(next)) next++;
    else if (label !== 'C') continue;
    rows.push(line.slice(10));
  }
  return rows;
}
