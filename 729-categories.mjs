// Table 4. Priority, pages, residence and look times in ms, NCY1–4.
export const categories = [
  [1, 44, 1000, 125, 14, 13, 9, 11],
  [1, 13, 1000, 500, 3, 2, 0, 2],
  [1, 26, 1000, 500, 4, 3, 2, 3],
  [2, 39, 1000, 500, 4, 4, 3, 4],
  [1, 13, 1000, 500, 8, 6, 0, 5],
  [1, 13, 2000, 500, 9, 7, 0, 5],
  [2, 13, 5000, 500, 10, 7, 0, 5],
  [1, 26, 1000, 500, 11, 9, 5, 8],
  [2, 26, 2000, 500, 12, 10, 6, 8],
  [3, 26, 5000, 500, 13, 10, 7, 8],
  [2, 39, 1000, 500, 14, 12, 8, 11],
  [2, 39, 3000, 500, 14, 13, 9, 11],
  [4, 39, 7500, 750, 15, 13, 10, 11],
  [3, 52, 2000, 500, 14, 15, 12, 11],
  [4, 52, 7500, 750, 15, 15, 13, 11],
];
export function writeCategories(words) {
  categories.forEach((row, i) =>
    row.forEach((x, j) =>
      words.setUint32(126976 + 32 * (i + 1) + 4 * j, j === 2 || j === 3 ? 1000 * x : x),
    ),
  );
  // Table 5 specifies proportions only. Spread lower priorities over the cycle.
  for (let i = 0; i < 32; i++)
    words.setUint8(127488 + i, i % 4 === 1 ? 2 : i % 16 === 7 ? 3 : i === 31 ? 4 : 1);
}
