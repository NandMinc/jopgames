// How common a word is, in words. The server sends { rank, common }: its place among all words, and whether JMdict calls it common.
const BANDS = [[1500, 'Very common'], [5000, 'Common'], [12_000, 'Fairly common'], [30_000, 'Uncommon'], [Infinity, 'Rare']];
export function howCommon({ rank, common }) {
  if (!rank) return { label: common ? 'Common' : 'Not ranked, probably rare', about: common ? 'A common word, but not one the frequency list has' : 'The frequency list doesn’t have it, which usually means it’s rare' };
  const place = `#${rank.toLocaleString('en')}`;
  return { label: `${BANDS.find(([most]) => rank <= most)[1]} · ${place}`, about: `${place} of the words written most often in Japanese. Lower is more common` };
}
