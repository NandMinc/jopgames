// The four characters, in seat order: a daruma, a lucky cat, a kappa and the moon's rabbit. All fixed drawings, no player text.
const INK = '#231815';
const eyes = (m) => (x, y) => (m === 'sad' ? `<path d="M${x - 9} ${y + 4}q9 -10 18 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
  : m === 'happy' ? `<path d="M${x - 10} ${y + 4}q10 -14 20 0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
    : `<circle cx="${x}" cy="${y}" r="7" fill="${INK}"/><circle cx="${x + 2}" cy="${y - 3}" r="2.2" fill="#fff"/>`);

const DRAW = [
  (m, eye) => `<ellipse cx="100" cy="186" rx="72" ry="9" fill="#c98f10"/>
    <path d="M100 14c58 0 82 44 82 92 0 50-28 78-82 78s-82-28-82-78c0-48 24-92 82-92z" fill="#d3202c"/>
    <path d="M150 32c22 18 32 46 32 74 0 50-28 78-82 78-20 0-37-4-50-12 84 6 120-52 100-140z" fill="#a51320"/>
    <path d="M100 48c44 0 58 18 58 42s-24 40-58 40-58-16-58-40 14-42 58-42z" fill="#fff6df"/>
    <path d="M52 66q18-16 38 0M110 66q20-16 38 0" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    ${eye(74,88)}${eye(126,88)}<path d="M84 ${m==='sad'?116:108}q16 ${m==='sad'?-10:12} 32 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M44 146q14 26 42 28M156 146q-14 26-42 28" fill="none" stroke="#f7bf2d" stroke-width="6" stroke-linecap="round"/>
    <text x="100" y="168" text-anchor="middle" font-family="Dela" font-size="30" fill="#f7bf2d">火</text>`,
  (m, eye) => `<ellipse cx="100" cy="186" rx="72" ry="9" fill="#c98f10"/>
    <path d="M148 ${m==='sad'?120:44}q26-8 28 14v54q-14 20-36 8z" fill="#1c4f9c"/>
    <path d="M38 20l36 22h52l36-22 2 62c0 36-28 50-64 50S36 118 36 82z" fill="#1c4f9c"/>
    <path d="M46 36l18 14-16 14zM154 36l-18 14 16 14z" fill="#f59aa0"/>
    <path d="M58 122h84c18 20 20 62-4 62H62c-24 0-22-42-4-62z" fill="#1c4f9c"/>
    <path d="M142 122c18 20 20 62-4 62H84c44-4 58-30 58-62z" fill="#143a75"/>
    <ellipse cx="100" cy="98" rx="38" ry="25" fill="#fff6df"/>
    ${m==='idle'?'<circle cx="70" cy="74" r="13" fill="#fff6df"/><circle cx="130" cy="74" r="13" fill="#fff6df"/>':'<ellipse cx="70" cy="74" rx="17" ry="13" fill="#fff6df"/><ellipse cx="130" cy="74" rx="17" ry="13" fill="#fff6df"/>'}${eye(70,74)}${eye(130,74)}<path d="M94 88h12l-6 7z" fill="#d3202c"/>
    <path d="M84 ${m==='sad'?112:102}q8 ${m==='sad'?-9:9} 16 0q8 ${m==='sad'?-9:9} 16 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <path d="M52 126q48 18 96 0" stroke="#d3202c" stroke-width="10" fill="none"/>
    <circle cx="100" cy="142" r="11" fill="#f7bf2d" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="100" cy="168" rx="22" ry="15" fill="#f7bf2d" stroke="${INK}" stroke-width="3"/>
    <text x="100" y="175" text-anchor="middle" font-family="Dela" font-size="19" fill="${INK}">水</text>`,
  (m, eye) => `<ellipse cx="100" cy="186" rx="72" ry="9" fill="#c98f10"/>
    <ellipse cx="100" cy="144" rx="66" ry="42" fill="#8a5a24"/>
    <path d="M58 122h84c16 22 14 62-6 62H64c-20 0-22-40-6-62z" fill="#17693a"/>
    <path d="M142 122c16 22 14 62-6 62h-30c30-8 40-30 36-62z" fill="#0f4f2a"/>
    <ellipse cx="100" cy="154" rx="30" ry="26" fill="#fff6df"/>
    <circle cx="100" cy="84" r="54" fill="#17693a"/>
    <path d="M134 42c30 24 24 82-18 94 14-22 26-54 18-94z" fill="#0f4f2a"/>
    <path d="M42 56l8-20 12 10 10-18 14 12 14-16 14 16 14-12 10 18 12-10 8 20q-58 22-116 0z" fill="${INK}"/>
    <ellipse cx="100" cy="38" rx="36" ry="11" fill="#fff6df"/>
    <ellipse cx="100" cy="37" rx="27" ry="6.5" fill="#6fb7d6"/>
    <circle cx="74" cy="78" r="16" fill="#fff6df"/>
    <circle cx="126" cy="78" r="16" fill="#fff6df"/>
    ${eye(74,79)}${eye(126,79)}<path d="M72 106q28-20 56 0-28 ${m==='sad'?12:26}-56 0z" fill="#f7bf2d" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M74 106q26 ${m==='sad'?-8:8} 52 0" fill="none" stroke="${INK}" stroke-width="4"/>
    <text x="100" y="165" text-anchor="middle" font-family="Dela" font-size="30" fill="#17693a">木</text>`,
  (m, eye) => `<ellipse cx="100" cy="186" rx="72" ry="9" fill="#c98f10"/>
    ${m === 'sad'
    ? '<path d="M74 62C48 44 20 58 14 92c-2 14 10 18 18 8 12-16 26-22 44-22z" fill="#6b2d86"/><path d="M126 62c26-18 54-4 60 30 2 14-10 18-18 8-12-16-26-22-44-22z" fill="#522067"/>'
    : '<path d="M70 66C46 28 48 2 66 4c20 2 30 32 28 58z" fill="#6b2d86"/><path d="M130 66c24-38 22-64 4-62-20 2-30 32-28 58z" fill="#522067"/><path d="M74 54C60 30 60 14 68 15c10 1 17 20 17 37zM126 54c14-24 14-40 6-39-10 1-17 20-17 37z" fill="#f59aa0"/>'}
    <path d="M58 126h84c18 20 20 58-4 58H62c-24 0-22-38-4-58z" fill="#6b2d86"/>
    <path d="M142 126c18 20 20 58-4 58H92c40-6 52-30 50-58z" fill="#522067"/>
    <circle cx="100" cy="94" r="50" fill="#6b2d86"/>
    <path d="M132 56c30 24 22 72-14 85 12-22 24-52 14-85z" fill="#522067"/>
    <ellipse cx="100" cy="108" rx="37" ry="25" fill="#fff6df"/>
    <circle cx="76" cy="88" r="16" fill="#fff6df"/>
    <circle cx="124" cy="88" r="16" fill="#fff6df"/>
    ${eye(76, 88)}${eye(124, 88)}
    <ellipse cx="66" cy="110" rx="7" ry="4.5" fill="#f59aa0"/>
    <ellipse cx="134" cy="110" rx="7" ry="4.5" fill="#f59aa0"/>
    <path d="M94 101h12l-6 7z" fill="#d3202c"/>
    <path d="M86 ${m === 'sad' ? 122 : 113}q7 ${m === 'sad' ? -8 : 8} 14 0q7 ${m === 'sad' ? -8 : 8} 14 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="100" cy="160" r="21" fill="#f7bf2d" stroke="${INK}" stroke-width="3"/>
    <text x="100" y="169" text-anchor="middle" font-family="Dela" font-size="25" fill="#6b2d86">月</text>`,
];

export const SEALS = ['火', '水', '木', '月'];

/** mood: idle, happy or sad */
export function face(seat, mood) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true">${DRAW[seat](mood, eyes(mood))}</svg>`;
  return document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true);
}
