// Lays words out as a crossword, one kana to a square.
import { toHiragana } from '../../site/kana.js';

const BIG = { ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ' };
/** A reading as squares. Small kana are written big, as Japanese crosswords do. */
export const squares = (reading) => [...toHiragana(reading)].map((c) => BIG[c] ?? c);

/** Where a word could go: crossing at least one other, and never side by side with one it doesn't cross. */
function places(grid, letters, most) {
  const out = [];
  const at = (row, col) => grid.cells.get(row * 100 + col);
  for (const [key, cell] of grid.cells) {
    if (cell.across && cell.down) continue;
    const across = !cell.across;
    const [down, right] = across ? [0, 1] : [1, 0];
    letters.forEach((letter, i) => {
      if (letter !== cell.letter) return;
      const row = Math.round(key / 100) - down * i;
      const col = key - Math.round(key / 100) * 100 - right * i;
      if (at(row - down, col - right) || at(row + down * letters.length, col + right * letters.length)) return;
      let crossings = 0;
      for (let j = 0; j < letters.length; j++) {
        const [r, c] = [row + down * j, col + right * j];
        const there = at(r, c);
        if (there) { if (there.letter !== letters[j] || (across ? there.across : there.down)) return; crossings++; } else if (at(r + right, c + down) || at(r - right, c - down)) return;
      }
      const box = [Math.min(grid.box[0], row), Math.min(grid.box[1], col), Math.max(grid.box[2], row + down * (letters.length - 1)), Math.max(grid.box[3], col + right * (letters.length - 1))];
      const [height, width] = [box[2] - box[0] + 1, box[3] - box[1] + 1];
      if (height > most || width > most) return;
      out.push({ row, col, across, box, score: crossings * 12 - height * width * 0.4 - Math.abs(height - width) });
    });
  }
  return out;
}

function put(grid, word, { row, col, across, box }) {
  word.letters.forEach((letter, i) => {
    const key = (row + (across ? 0 : i)) * 100 + col + (across ? i : 0);
    const cell = grid.cells.get(key) ?? { letter };
    cell[across ? 'across' : 'down'] = true;
    grid.cells.set(key, cell);
  });
  grid.box = box;
  grid.words.push({ ...word, row, col, across });
}

function attempt(pools, total, most, random) {
  const grid = { cells: new Map(), box: null, words: [] };
  const left = pools.map((pool) => pool.map((word) => [random(), word]).sort((a, b) => a[0] - b[0]).map(([, word]) => word));
  const used = new Set();
  const spent = (word) => used.has(word.letters.join('')) || used.has(word.english) || used.has(word.word);
  const find = (words) => {
    let best = null;
    for (const word of words) {
      if (spent(word)) continue;
      for (const place of places(grid, word.letters, most)) {
        const score = place.score + word.letters.length + random() * 6;
        if (!best || score > best.score) best = { word, place, score };
      }
    }
    return best;
  };
  while (grid.words.length < total) {
    const owner = grid.words.length % pools.length;
    let best = null;
    if (!grid.words.length) {
      const word = left[owner].find((w) => w.letters.length >= 4) ?? left[owner][0];
      best = word && { word, place: { row: 0, col: 0, across: true, box: [0, 0, 0, word.letters.length - 1], score: 0 } };
    } else {
      // Every other word is one to read, if one fits
      const reading = Math.floor(grid.words.length / pools.length) % 2 === 1;
      best = (reading && find(left[owner].filter((w) => w.readable))) || find(left[owner]);
    }
    if (!best) break;
    put(grid, { ...best.word, owner }, best.place);
    for (const x of [best.word.letters.join(''), best.word.english, best.word.word]) used.add(x);
  }
  // Everyone has the same number of words. The last ones in can always come out without splitting the grid
  grid.words.length -= grid.words.length % pools.length;
  return { words: grid.words, tight: grid.words.length * 100 - grid.cells.size * 2 - (grid.box[2] - grid.box[0] + 1) * (grid.box[3] - grid.box[1] + 1) };
}

/** `pools` has each player's words, as { word, kana, english, letters, readable }. Returns the size, and the words with their squares and numbers. */
export function layOut(pools, total, most, random) {
  // The best of several: the most words first, then the most crossings in the least room
  const { words } = Array.from({ length: 10 }, () => attempt(pools, total, most, random)).reduce((a, b) => (b.tight > a.tight ? b : a));
  const top = Math.min(...words.map((w) => w.row));
  const left = Math.min(...words.map((w) => w.col));
  const height = Math.max(...words.map((w) => w.row + (w.across ? 1 : w.letters.length))) - top;
  const width = Math.max(...words.map((w) => w.col + (w.across ? w.letters.length : 1))) - left;
  const placed = words.map(({ row, col, ...w }) => ({ ...w, cells: w.letters.map((_, i) => (row - top + (w.across ? 0 : i)) * width + col - left + (w.across ? i : 0)) }));
  const starts = [...new Set(placed.map((w) => w.cells[0]))].sort((a, b) => a - b);
  return { width, height, words: placed.map((w) => ({ ...w, n: starts.indexOf(w.cells[0]) + 1 })).sort((a, b) => Number(b.across) - Number(a.across) || a.n - b.n) };
}
