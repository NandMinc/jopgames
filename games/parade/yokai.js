// What you meet in Night Parade. Its charms and stops are in page/names.js, which the page needs too. Numbers are tuned with bots: see tests/parade.test.js and docs/DESIGN.md.

/**
 * Moves, which a yokai goes through in order: `hit` half the party, `all` of it, `drain` (a hit that heals it), `curse` (haunts you with
 * a word), `brace` (takes half damage that round), `charge` (the next blow is double). The number is how hard, 1 being usual for the area.
 */
export const AREAS = [
  { blow: 5, hp: 15, foes: [
    { sign: '河', word: '河童', kana: 'かっぱ', name: 'Kappa, the river imp', moves: [['hit', 1], ['hit', 1], ['brace']] },
    { sign: '狸', word: '狸', kana: 'たぬき', name: 'Tanuki, the trickster', moves: [['curse', 1], ['hit', 1.2], ['all', 0.5]] },
    { sign: '火', word: '鬼火', kana: 'おにび', name: 'Onibi, ghost fire', moves: [['all', 0.6], ['all', 0.6], ['charge']] },
  ], elite: { sign: '天', word: '天狗', kana: 'てんぐ', name: 'Tengu of the high pines', moves: [['charge'], ['hit', 1], ['all', 0.7], ['curse', 1]] },
  boss: { sign: '狐', word: '九尾の狐', kana: 'きゅうびのきつね', name: 'The nine-tailed fox', moves: [['curse', 1], ['all', 0.7], ['hit', 1.3], ['charge'], ['all', 0.7]] } },
  { blow: 7, hp: 21, foes: [
    { sign: '猫', word: '猫又', kana: 'ねこまた', name: 'Nekomata, the two-tailed cat', moves: [['hit', 1], ['drain', 0.8], ['hit', 1]] },
    { sign: '傘', word: '唐傘', kana: 'からかさ', name: 'Karakasa, the umbrella ghost', moves: [['brace'], ['all', 0.7], ['curse', 1]] },
    { sign: '雪', word: '雪女', kana: 'ゆきおんな', name: 'Yuki-onna, the snow woman', moves: [['all', 0.6], ['drain', 1], ['curse', 1]] },
  ], elite: { sign: '鵺', word: '鵺', kana: 'ぬえ', name: 'Nue, the thing that cries at night', moves: [['curse', 2], ['hit', 1.2], ['all', 0.7]] },
  boss: { sign: '酒', word: '酒呑童子', kana: 'しゅてんどうじ', name: 'Shuten-dōji, king of the oni', moves: [['hit', 1.2], ['charge'], ['hit', 1], ['drain', 1], ['curse', 2]] } },
  { blow: 9, hp: 27, foes: [
    { sign: '牛', word: '牛鬼', kana: 'うしおに', name: 'Ushi-oni, the ox demon', moves: [['charge'], ['hit', 1], ['hit', 1]] },
    { sign: '姥', word: '山姥', kana: 'やまんば', name: 'Yamanba, the mountain witch', moves: [['curse', 2], ['drain', 1], ['all', 0.6]] },
    { sign: '鬼', word: '鬼', kana: 'おに', name: 'Oni', moves: [['hit', 1.2], ['all', 0.7], ['brace']] },
  ], elite: { sign: '蜘', word: '土蜘蛛', kana: 'つちぐも', name: 'Tsuchigumo, the earth spider', moves: [['all', 0.6], ['curse', 2], ['drain', 1.2]] },
  boss: { sign: '蛇', word: '八岐大蛇', kana: 'やまたのおろち', name: 'Yamata no Orochi, the eight-headed serpent', moves: [['all', 0.7], ['curse', 2], ['charge'], ['all', 0.7], ['hit', 1.4]] } },
];

/** How much harder blows are by party size. Alone, every hit is yours; together, half of you are hit and anyone can heal and block. */
export const MIGHT = { 1: 0.85, 2: 1.65, 3: 1.6, 4: 1.75 };
