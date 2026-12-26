// A little picture for each of Hanko's themes, drawn like its characters. All fixed drawings, no player text.
import { picture } from './ui.js';

const INK = '#231815';
const [RED, BLUE, GREEN, PURPLE, GOLD, CREAM, WHITE, PINK, WOOD] = ['#d3202c', '#1c4f9c', '#17693a', '#6b2d86', '#f7bf2d', '#fff6df', '#fffdf6', '#f59aa0', '#b9743a'];

const DRAW = {
  // A rice ball with a smile
  food: `<path d="M32 7c5 0 8 4 11 9l13 23c4 8 1 17-9 17H17C7 56 4 47 8 39l13-23c3-5 6-9 11-9z" fill="${WHITE}"/>
    <path d="M20 36h24v20H20z" fill="${INK}"/><circle cx="26" cy="26" r="1.900" fill="${INK}" stroke="none"/><circle cx="38" cy="26" r="1.900" fill="${INK}" stroke="none"/>
    <path d="M29 29q3 3.500 6 0" fill="none" stroke-width="2.200"/><path d="M19.500 30h3M41.500 30h3" stroke="${PINK}" stroke-width="3.500"/>`,
  // A folding fan with a red sun
  thing: `<path d="M32 54L4 27C11 14 21 8 32 8s21 6 28 19z" fill="${WHITE}"/><path d="M32 54L20.500 37.500Q32 30 43.500 37.500z" fill="${WOOD}"/>
    <circle cx="32" cy="20.500" r="7.500" fill="${RED}" stroke="none"/><path d="M32 54L16 14.500M32 54L48 14.500M32 54V34" fill="none" stroke-width="1.600"/><circle cx="32" cy="53" r="3.600" fill="${GOLD}"/>`,
  // A shrine gate
  place: `<path d="M16 24h7l-1 33h-8zM41 24h7l2 33h-8z" fill="${RED}"/><path d="M10 29h44v7H10z" fill="${RED}"/><path d="M28.500 21h7v9h-7z" fill="${GOLD}"/>
    <path d="M4 9q28 7 56 0l-3 9q-25 5-50 0z" fill="${RED}"/><path d="M4 9q28 7 56 0l-1.200 4.200q-26.800 6-53.600 0z" fill="${INK}"/><path d="M11 57h14M39 57h14" stroke-width="4"/>`,
  // Mount Fuji, the sun and a wave
  life: `<circle cx="47" cy="16" r="9" fill="${RED}"/><path d="M4 50L23 16q5-5 10 0l21 34z" fill="${BLUE}"/><path d="M15.700 29L23 16q5-5 10 0l8 13-5.500 3-4-4.500-4 5.500-4-5.500-3.500 4z" fill="${WHITE}"/>
    <path d="M3 47q7.200-7 14.500 0t14.500 0 14.500 0 14.500 0v11H3z" fill="#6fb7d6"/><path d="M10 53h9M27 53h10M45 53h8" stroke="${WHITE}" stroke-width="2.200"/>`,
  // A festival drum, being hit
  act: `<path d="M12 27q-5 14 2 26h36q7-12 2-26z" fill="${RED}"/><ellipse cx="32" cy="27" rx="20" ry="8" fill="${CREAM}"/><path d="M16 38h.100M24 41.500h.100M32 42.500h.100M40 41.500h.100M48 38h.100" stroke="${GOLD}" stroke-width="4.500"/>
    <path d="M7 6l18 17M57 6L39 23" stroke-width="7"/><path d="M7 6l18 17M57 6L39 23" stroke="${GOLD}" stroke-width="3"/><path d="M32 5v8M24 7l2 6M40 7l-2 6" stroke-width="2.500"/>`,
  // A kokeshi doll
  mind: `<path d="M21 34h22q6 12 3 23H18q-3-11 3-23z" fill="${PURPLE}"/><path d="M25 34l7 9 7-9z" fill="${CREAM}"/><path d="M18 47h28" stroke="${GOLD}" stroke-width="4"/>
    <circle cx="32" cy="21" r="15.500" fill="${CREAM}"/><path d="M16.500 21Q16 5.500 32 5.500T47.500 21Q41 19 38 12.500 30 19 16.500 21z" fill="${INK}"/>
    <path d="M24.500 24q2-2.500 4 0M35.500 24q2-2.500 4 0" fill="none" stroke-width="2"/><path d="M30.500 30h3" stroke="${RED}" stroke-width="3"/><path d="M22 28.500h2M40 28.500h2" stroke="${PINK}" stroke-width="3.500"/>`,
  // A scroll and a brush
  idea: `<path d="M13 13h32v39H13z" fill="${WHITE}"/><path d="M8 7h42v8H8zM8 50h42v8H8z" fill="${GREEN}"/><path d="M20 23h17M20 30h11M20 37h7" stroke-width="2.600"/>
    <path d="M56 15l5 4-20 24-5-4z" fill="${WOOD}"/><path d="M36 39l5 4q-3 7-12 7 4-4 7-11z" fill="${INK}"/>`,
};

export const themePicture = (theme) => picture(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round">${DRAW[theme]}</svg>`);
