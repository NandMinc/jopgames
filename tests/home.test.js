import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { games } from '../games/index.js';
import { MOVES } from '../site/home.js';

const css = readFileSync(new URL('../site/style.css', import.meta.url), 'utf8');

test('every logo acts out its game, with moves the site knows', () => {
  for (const id of games.keys()) {
    const svg = readFileSync(new URL(`../games/${id}/page/logo.svg`, import.meta.url), 'utf8');
    const used = [...svg.matchAll(/class="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(used.length > 0, `${id}: nothing moves`);
    for (const move of used) assert.ok(MOVES.includes(move), `${id}: ${move}`);
    // Shown inside the page, so nothing its security rules block, and no ids that could clash with another logo's
    assert.doesNotMatch(svg, /<style|style=|<script|\son\w+=|\sid=/, id);
    // CSS moves turn around the part's middle, which would misplace a part that also has its own transform
    assert.doesNotMatch(svg, /<[^>]*(class="[^>]*\stransform=|\stransform="[^>]*class=)/, id);
    for (const [line] of svg.matchAll(/<[^>]*class="draw"[^>]*>/g)) assert.match(line, /pathLength="100"/, id);
  }
  for (const move of MOVES) assert.ok(css.includes(`.playing .${move} {`), move);
});

test('the home page stays still for people who ask for less motion', () => {
  const rule = css.split('\n').find((line) => line.startsWith('@media (prefers-reduced-motion: reduce)') && line.includes('.home'));
  for (const part of ['.home .top *', '.home .top::after', '.tile *', 'animation: none']) assert.ok(rule.includes(part), part);
});

test('the avatars in the header only float: nothing to read or click', () => {
  const page = readFileSync(new URL('../site/home.js', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /[\u3040-\u30ff\u4e00-\u9fff]|onclick|bubble/);
  assert.match(css, /\.sea \{[^}]*pointer-events: none/);
  assert.doesNotMatch(css, /pointer-events: auto/);
});
