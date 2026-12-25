// The avatars people choose from: simple drawings, each in any color. A player's avatar is just two numbers, { model, color },
// so nobody can put their own picture on someone else's screen. Add new ones at the end, or people's choices will move.
const INK = '#14284b';
/** The color itself, and a pale one for the light parts at a drawing's edge: there's no background, and pages are white or dark. */
export const COLORS = [
  ['Red', '#ef5b5b', '#ffdcd8'], ['Orange', '#ff9445', '#ffe6cf'], ['Yellow', '#ffcb2e', '#fff3c4'], ['Green', '#4cbb6c', '#d8f3dc'], ['Teal', '#2bb8b0', '#cdf3ef'],
  ['Blue', '#4a90e8', '#d8e8ff'], ['Purple', '#9470dc', '#e8defb'], ['Pink', '#f583b2', '#ffe0ec'], ['Brown', '#ab7a52', '#f0e0d0'], ['Gray', '#8492a6', '#e4e9ef'],
];

const both = (half) => `${half}<g transform="translate(100 0) scale(-1 1)">${half}</g>`;
const eyes = (y = 54, x = 37, r = 4.5) => both(`<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`);
const line = (d, width = 3.5, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const smile = (y = 66) => line(`M43 ${y}q7 7 14 0`);
const oval = (x, y, w, h, color) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${color}"/>`;
const shape = (d, color, more = '') => `<path d="${d}" fill="${color}" ${more}/>`;
const blush = (y = 65) => both(`<ellipse cx="28" cy="${y}" rx="5" ry="3.500" fill="#ff7d8f" opacity=".55"/>`);
const shade = 'opacity=".22"';

/** [name, how to draw it in color c, with pale p] on a 100 × 100 square. */
export const MODELS = [
  ['Cat', (c) => both(shape('M20 52V18q0-5 5-2l22 16z', c) + shape('M27 36V25l10 8z', '#ffd5dc')) + oval(50, 57, 32, 28, c) + eyes() + shape('M46 62h8l-4 5z', INK) + line('M42 70q4 3 8-2 4 5 8 2', 3) + both(line('M21 59l9 1.500M22 68l8-1.500', 2.5))],
  ['Dog', (c) => oval(50, 54, 30, 30, c) + both(shape('M30 26Q10 22 11 48q1 18 10 18 8 0 9-22z', c) + shape('M30 26Q10 22 11 48q1 18 10 18 8 0 9-22z', INK, shade)) + oval(50, 68, 16, 13, '#fff') + eyes(50) + oval(50, 62, 6, 4.5, INK) + line('M50 66v5m-7 1q7 6 14 0', 3)],
  ['Fox', (c, p) => shape('M50 90Q22 78 16 50L19 15q1-4 5-1l18 15h16l18-15q4-3 5 1l3 35Q78 78 50 90z', c) + both(shape('M50 90Q24 78 17 54q18-2 33 24z', p)) + eyes(53, 36) + oval(50, 85, 6, 4.5, INK)],
  ['Bear', (c) => both(`<circle cx="25" cy="30" r="12" fill="${c}"/><circle cx="25" cy="30" r="6" fill="${INK}" ${shade}/>`) + oval(50, 56, 33, 30, c) + oval(50, 67, 14, 11, '#fff3e2') + eyes(50) + oval(50, 62, 5.5, 4, INK) + line('M44 70q6 5 12 0', 3)],
  ['Panda', (c) => both(`<circle cx="25" cy="29" r="12" fill="${c}"/>`) + `<ellipse cx="50" cy="56" rx="32" ry="29" fill="#fff" stroke="${c}" stroke-width="3"/>` + both(`<ellipse cx="36" cy="53" rx="9" ry="11" transform="rotate(25 36 53)" fill="${c}"/>`) + eyes(53, 37, 4) + oval(50, 65, 5, 3.5, INK) + smile(71)],
  ['Rabbit', (c) => both(oval(36, 26, 9, 24, c) + oval(36, 27, 4, 16, '#ffd5dc')) + oval(50, 63, 29, 25, c) + eyes(59, 38) + blush(69) + shape('M46.500 66h7l-3.500 4z', INK) + line('M43 73q3.500 3 7-1 3.500 4 7 1', 3)],
  ['Frog', (c) => both(`<circle cx="30" cy="34" r="14" fill="${c}"/><circle cx="30" cy="33" r="8.500" fill="#fff"/><circle cx="31" cy="34" r="4.500" fill="${INK}"/>`) + oval(50, 60, 36, 25, c) + line('M30 62q20 16 40 0') + blush(62)],
  ['Penguin', (c) => shape('M50 12c24 0 33 20 33 44S70 90 50 90 17 80 17 56s9-44 33-44z', c) + both(oval(39, 48, 14, 16, '#fff')) + oval(50, 70, 20, 17, '#fff') + eyes(46, 40) + shape('M42 55h16l-8 9z', '#ff9d2e')],
  ['Owl', (c) => shape('M18 16q14 8 32 8t32-8q4 18 1 40c-2 22-15 34-33 34S19 78 17 56q-3-22 1-40z', c) + both(`<circle cx="35" cy="46" r="14" fill="#fff"/><circle cx="37" cy="46" r="6.500" fill="${INK}"/>`) + shape('M44 56h12l-6 11z', '#ff9d2e') + line('M38 76l4 4 4-4M54 76l4 4 4-4', 3)],
  ['Pig', (c) => both(shape('M22 44q-6-20 0-24 8-1 20 10z', c) + shape('M22 44q-6-20 0-24 8-1 20 10z', INK, shade)) + oval(50, 56, 33, 30, c) + eyes(49, 34) + oval(50, 63, 13, 10, '#fff') + both(oval(45.5, 63, 2.5, 4, INK)) + line('M43 78q7 4 14 0', 3)],
  ['Octopus', (c) => shape('M50 12c22 0 32 15 32 33 0 12-5 16-3 24 1 6 7 5 9 9 1 5-10 9-17 2-3 9-13 9-16 1-2 8-8 8-10 0-3 8-13 8-16-1-7 7-18 3-17-2 2-4 8-3 9-9 2-8-3-12-3-24 0-18 10-33 32-33z', c) + eyes(46, 38, 5) + `<circle cx="50" cy="59" r="5" fill="${INK}"/>` + blush(56)],
  ['Fish', (c) => shape('M66 52L92 30q4 22 0 44z', c) + oval(43, 52, 34, 25, c) + shape('M36 30q10-18 24-12l-4 16z', c) + `<circle cx="27" cy="46" r="8" fill="#fff"/><circle cx="26" cy="46" r="4.500" fill="${INK}"/>` + line('M14 60q6 4 11 0', 3) + line('M46 40q8 12 0 24M58 42q6 10 0 20', 3, '#ffffffa0')],
  ['Rice ball', (c) => shape('M50 13q8 0 13 9l24 44q8 20-12 22H25Q5 86 13 66l24-44q5-9 13-9z', '#fff', `stroke="${c}" stroke-width="3"`) + shape('M33 66h34v22H33z', c) + eyes(48, 40) + smile(55) + blush(56)],
  ['Mushroom', (c) => shape('M31 52h38l3 28q0 10-22 10t-22-10z', '#fff3e2') + shape('M50 10c26 0 40 18 40 34 0 10-14 13-40 13S10 54 10 44c0-16 14-34 40-34z', c) + '<circle cx="50" cy="28" r="9" fill="#fff"/><circle cx="25" cy="40" r="6" fill="#fff"/><circle cx="75" cy="40" r="6" fill="#fff"/>' + eyes(69, 41, 4) + smile(76)],
  ['Cactus', (c) => line('M34 58H24q-6 0-6-6V42M66 50h10q6 0 6-6V34', 11, c) + shape('M32 80V34q0-20 18-20t18 20v46z', c) + shape('M27 74h46l-5 17H32z', '#c96f45') + `<circle cx="50" cy="14" r="7" fill="#ff7d9c"/><circle cx="50" cy="14" r="3" fill="#ffe27a"/>` + eyes(44, 42, 4) + smile(52)],
  ['Ghost', (c) => shape('M50 11c21 0 32 15 32 35v40q-1 6-6 1l-5-5-8 8-6.500-8-6.500 8-6.500-8-6.500 8-8-8-5 5q-5 5-6-1V46c0-20 11-35 32-35z', c) + eyes(44, 38, 5) + oval(50, 58, 5, 7, INK) + blush(54)],
  ['Robot', (c) => line('M50 26V14', 4, c) + `<circle cx="50" cy="12" r="5" fill="#ff6b6b"/>` + both(`<rect x="8" y="46" width="12" height="20" rx="4" fill="${c}"/><rect x="8" y="46" width="12" height="20" rx="4" fill="${INK}" ${shade}/>`) + `<rect x="16" y="26" width="68" height="60" rx="14" fill="${c}"/><rect x="25" y="38" width="50" height="24" rx="10" fill="${INK}"/>` + both('<circle cx="38" cy="50" r="5" fill="#8ff0ff"/>') + `<rect x="35" y="70" width="30" height="8" rx="4" fill="#fff"/>` + line('M45 70v8M55 70v8', 2)],
  ['Alien', (c) => both(line('M38 24L28 10', 4, c) + `<circle cx="27" cy="9" r="5" fill="${c}"/>`) + shape('M50 18c25 0 35 14 33 31-2 20-20 41-33 41S19 69 17 49c-2-17 8-31 33-31z', c) + both(`<ellipse cx="35" cy="51" rx="9" ry="13" transform="rotate(-25 35 51)" fill="${INK}"/><circle cx="33" cy="46" r="3" fill="#fff"/>`) + line('M44 76q6 4 12 0', 3)],
  ['Ninja', (c) => shape('M76 32l18-9-4 12 7 9-20-2z', c) + `<circle cx="50" cy="53" r="35" fill="${c}"/><rect x="21" y="42" width="58" height="21" rx="10.500" fill="#ffe0c2"/>` + line('M17 36q33-13 66 0', 7) + eyes(53, 38) + both(line('M32 45l9 3', 3))],
  ['Daruma', (c) => shape('M50 10c25 0 37 20 37 42S72 91 50 91 13 74 13 52s12-42 37-42z', c) + oval(50, 47, 26, 21, '#fff3e2') + both(line('M30 37q7-6 14 1', 5) + '<circle cx="38" cy="47" r="6" fill="#fff"/>') + eyes(47, 38, 3.5) + line('M44 59q6 4 12 0', 3) + line('M40 77q10 7 20 0', 4, '#ffe27a')],
];

const within = (n, list) => Number.isInteger(n) && n >= 0 && n < list.length;
export const isAvatar = (avatar) => within(avatar?.model, MODELS) && within(avatar?.color, COLORS);
export const avatarSvg = ({ model, color }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">${MODELS[model][1](COLORS[color][1], COLORS[color][2])}</svg>`;
