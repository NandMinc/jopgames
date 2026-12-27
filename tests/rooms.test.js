import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { games } from '../games/index.js';
import { createApp } from '../server/app.js';
import { LIMITS, makeRooms, problem } from '../server/rooms.js';
import { avatarSvg } from '../site/avatars.js';

/** The smallest game there is: first to say "win" wins. */
const tiny = {
  id: 'tiny', name: 'Tiny', about: '', rules: [], players: [2, 3], settings: [{ id: 'speed', label: 'Speed', options: [[1, 'slow'], [2, 'fast']], default: 1 }, { id: 'loud', label: 'Loud', default: false }],
  start: ({ players }) => ({ players, over: false, winner: null, gone: [] }),
  act(state, id, move) { if (move.say !== 'win') throw problem('No.'); Object.assign(state, { over: true, winner: id }); },
  timeUp() {},
  leave: (state, id) => { state.gone.push(id); },
  view: (state, you) => ({ winner: state.winner, gone: state.gone, you }),
};

describe('lobbies', () => {
  let time;
  let rooms;
  beforeEach(() => { time = 0; rooms = makeRooms({ games: new Map([['tiny', tiny]]), tools: {}, now: () => time }); });
  const page = (code, who) => { const seen = []; const stop = rooms.listen(code, who, { send: (s) => seen.push(structuredClone(s)), end: () => seen.push('end') }); return { now: () => seen.at(-1), stop }; };
  function pair() {
    const { code } = rooms.create('ann', { game: 'tiny', name: 'Ann' });
    const a = page(code, 'ann');
    rooms.join(code, 'ben', { name: 'Ben' });
    return { code, a, b: page(code, 'ben') };
  }

  it('plays a whole game, twice', () => {
    const { code, a, b } = pair();
    rooms.start(code, 'ann');
    assert.equal(b.now().playing, true);
    assert.throws(() => rooms.act(code, 'ben', { say: 'no' }), /No/);
    rooms.act(code, 'ben', { say: 'win' });
    assert.deepEqual([a.now().playing, a.now().view.winner, a.now().view.you], [false, b.now().you, a.now().you]);
    assert.notEqual(a.now().you, b.now().you);
    rooms.start(code, 'ann');
    assert.deepEqual([a.now().playing, a.now().view.winner], [true, null]);
  });
  it('lets the host change the game between games, and everyone stays', () => {
    const duo = { ...tiny, id: 'duo', name: 'Duo', players: [2, 2], settings: [{ id: 'length', label: 'Length', options: [[5, 'short'], [9, 'long']], default: 9 }] };
    rooms = makeRooms({ games: new Map([['tiny', tiny], ['duo', duo]]), tools: {}, now: () => time });
    const { code, a, b } = pair();
    const people = b.now().players;
    assert.throws(() => rooms.change(code, 'ben', { game: 'duo' }), /Only the host/);
    assert.throws(() => rooms.change(code, 'ann', { game: 'chess' }), /isn't on the menu/);
    rooms.start(code, 'ann');
    assert.throws(() => rooms.change(code, 'ann', { game: 'duo' }), /once this game is over/);
    rooms.act(code, 'ben', { say: 'win' });
    rooms.change(code, 'ann', { game: 'duo' });
    assert.deepEqual([b.now().game, b.now().settings, b.now().view, b.now().players], ['duo', { length: 9 }, null, people]);
    rooms.start(code, 'ann');
    assert.deepEqual([a.now().playing, a.now().nth], [true, 2]);
    rooms.act(code, 'ben', { say: 'win' });

    rooms.change(code, 'ann', { game: 'tiny' });
    rooms.join(code, 'cat', { name: 'Cat' });
    rooms.change(code, 'ann', { settings: { speed: 2 } });
    assert.throws(() => rooms.change(code, 'ann', { game: 'duo' }), /up to 2 players, and there are 3/);
    assert.deepEqual([b.now().game, b.now().settings.speed, b.now().players.length], ['tiny', 2, 3]);
  });
  describe('votes', () => {
    function three() {
      const { code, a, b } = pair();
      rooms.join(code, 'cat', { name: 'Cat' });
      const c = page(code, 'cat');
      rooms.start(code, 'ann');
      return { code, a, b, c };
    }
    it('restart the game, or go back to the lobby, once more than half agree', () => {
      for (const kind of ['restart', 'lobby']) {
        const { code, a, b, c } = three();
        rooms.vote(code, 'ben', { call: kind });
        const { vote } = a.now();
        assert.deepEqual([vote.kind, vote.by, vote.yes, vote.need, vote.asked, b.now().vote.asked, a.now().nth], [kind, b.now().you, 1, 2, true, false, 1]);
        rooms.vote(code, 'cat', { n: vote.n, yes: true });
        assert.deepEqual([c.now().vote, c.now().voted.passed, c.now().playing, c.now().nth], [null, true, kind === 'restart', kind === 'restart' ? 2 : 1]);
        assert.equal(c.now().view === null, kind === 'lobby');
        rooms.stop();
      }
    });
    it('need both of two players, and a refresh doesn’t change that', () => {
      const { code, a, b } = pair();
      rooms.start(code, 'ann');
      b.stop();
      rooms.vote(code, 'ann', { call: 'restart' });
      assert.deepEqual([a.now().vote.need, a.now().nth], [2, 1]);
      rooms.vote(code, 'ben', { n: a.now().vote.n, yes: false });
      assert.deepEqual([a.now().vote, a.now().voted.passed, a.now().nth], [null, false, 1]);
    });
    it('can’t be spammed: one at a time, one answer each, and a wait after one fails', () => {
      const { code, a } = three();
      rooms.vote(code, 'ann', { call: 'restart' });
      const { n } = a.now().vote;
      assert.throws(() => rooms.vote(code, 'ben', { call: 'lobby' }), /already a vote/);
      assert.throws(() => rooms.vote(code, 'ann', { n, yes: true }), /already voted/);
      rooms.vote(code, 'ben', { n, yes: false });
      assert.throws(() => rooms.vote(code, 'ben', { n, yes: true }), /already voted/);
      rooms.vote(code, 'cat', { n, yes: false });
      assert.throws(() => rooms.vote(code, 'cat', { n, yes: true }), /is over/);
      time += 5000;
      assert.throws(() => rooms.vote(code, 'ann', { call: 'lobby' }), { status: 429 });
      rooms.leave(code, 'ann');
      rooms.join(code, 'ann', { name: 'Ann' });
      assert.throws(() => rooms.vote(code, 'ann', { call: 'lobby' }), { status: 403 }); // watching now
      rooms.vote(code, 'ben', { call: 'restart' }); // others may
      rooms.vote(code, 'cat', { n: n + 1, yes: true });
      assert.throws(() => rooms.vote(code, 'ann', { call: 'lobby' }), { status: 429 }); // leaving doesn't clear the wait
      time += LIMITS.voteAgainMs;
      rooms.vote(code, 'ann', { call: 'lobby' });
      rooms.stop();
    });
    it('take only real votes, and end with the game', () => {
      const { code, a } = three();
      assert.throws(() => rooms.vote(code, 'ann', { call: 'win' }), /no such vote/);
      assert.throws(() => rooms.vote(code, 'zed', { call: 'restart' }), { status: 403 });
      rooms.vote(code, 'ann', { call: 'restart' });
      assert.throws(() => rooms.vote(code, 'ben', { n: a.now().vote.n, yes: 'yes' }), /yes or no/);
      rooms.act(code, 'ben', { say: 'win' });
      assert.deepEqual([a.now().vote, a.now().playing], [null, false]);
      assert.throws(() => rooms.vote(code, 'ann', { call: 'restart' }), { status: 409 });
    });
    it('run out after a while', (t) => {
      t.mock.timers.enable({ apis: ['setTimeout'] });
      const { code, a } = three();
      rooms.vote(code, 'ann', { call: 'lobby' });
      t.mock.timers.tick(LIMITS.voteMs);
      assert.deepEqual([a.now().vote, a.now().voted.passed, a.now().playing], [null, false, true]);
    });
  });
  it('only lets the host run things, and never shows anyone the secret', () => {
    const { code, a, b } = pair();
    for (const act of [() => rooms.start(code, 'ben'), () => rooms.change(code, 'ben', {}), () => rooms.kick(code, 'ben', { player: a.now().you }), () => rooms.start(code, 'stranger')]) assert.throws(act, { status: 403 });
    rooms.kick(code, 'ann', { player: b.now().you });
    assert.equal(b.now().you, null);
    assert.ok(!JSON.stringify(a.now()).includes('ann'));
  });
  it('lets you change your name, kept unique, even during a game', () => {
    const { code, a, b } = pair();
    rooms.rename(code, 'ben', { name: ' ANN ' });
    assert.deepEqual(a.now().players.map((p) => p.name), ['Ann', 'ANN 2']);
    rooms.rename(code, 'ann', { name: 'Ann' }); // your own name isn't taken
    rooms.start(code, 'ann');
    rooms.rename(code, 'ben', { name: 'Benny' });
    assert.equal(a.now().names[b.now().you], 'Benny');
    assert.throws(() => rooms.rename(code, 'ben', { name: '  ' }), /name/);
    assert.throws(() => rooms.rename(code, 'zed', { name: 'Zed' }), { status: 403 });
  });
  it('shows avatars, and only ones that exist', () => {
    const { code, a } = pair();
    rooms.avatar(code, 'ben', { model: 19, color: 9, svg: '<script>' });
    assert.deepEqual(a.now().players[1].avatar, { model: 19, color: 9 });
    for (const bad of [{}, { model: 20, color: 0 }, { model: 0, color: 10 }, { model: -1, color: 0 }, { model: '1', color: 0 }, { model: 0.5, color: 0 }]) assert.throws(() => rooms.avatar(code, 'ben', bad), /doesn’t exist/);
    assert.throws(() => rooms.avatar(code, 'zed', { model: 0, color: 0 }), { status: 403 });
    for (let model = 0; model < 20; model++) assert.doesNotMatch(avatarSvg({ model, color: 0 }), /undefined|NaN/);
  });
  it('gives each game its players’ levels', () => {
    let got;
    const real = tiny.start;
    tiny.start = (o) => { got = o.levels; return real(o); };
    const { code, a, b } = pair();
    rooms.level(code, 'ben', { level: 6 });
    assert.deepEqual(a.now().players.map((p) => p.level), [2, 6]);
    for (const level of [0, 7, 1.5, '3', null, undefined]) assert.throws(() => rooms.level(code, 'ben', { level }), /doesn’t exist/);
    rooms.start(code, 'ann');
    tiny.start = real;
    assert.deepEqual(got, { [a.now().you]: 2, [b.now().you]: 6 });
  });
  it('checks settings, and keeps them during a game', () => {
    const { code, a } = pair();
    rooms.change(code, 'ann', { settings: { speed: 2, loud: true }, listed: true });
    assert.deepEqual([a.now().settings, a.now().listed], [{ speed: 2, loud: true }, true]);
    for (const settings of [{ speed: 3 }, { speed: '2' }, { loud: 1 }, { __proto__: null, constructor: 1 }]) assert.throws(() => rooms.change(code, 'ann', { settings }), /exist/);
    rooms.start(code, 'ann');
    assert.throws(() => rooms.change(code, 'ann', { settings: { speed: 1 } }), { status: 409 });
  });
  it('names: needed, tidied, and never the same twice', () => {
    const { code, a } = pair();
    assert.throws(() => rooms.join(code, 'cat', { name: ' \u202e ' }), /name/);
    rooms.join(code, 'cat', { name: '  ANN ' });
    assert.equal(a.now().players[2].name, 'ANN 2');
    assert.throws(() => rooms.join(code, 'dan', { name: 'Dan' }), /full/);
  });
  it('someone who joins during a game plays in the next one', () => {
    const { code, a } = pair();
    rooms.start(code, 'ann');
    rooms.join(code, 'cat', { name: 'Cat' });
    assert.equal(a.now().playing, true);
    assert.equal(a.now().players.length, 3);
  });
  it('needs two people who are really there', () => {
    const { code, b } = pair();
    b.stop();
    assert.throws(() => rooms.start(code, 'ann'), /at least 2/);
  });
  it('passes the host on, tells the game who left, and closes when empty', () => {
    const { code, a, b } = pair();
    rooms.start(code, 'ann');
    const ann = a.now().you;
    rooms.leave(code, 'ann');
    assert.deepEqual([b.now().host, b.now().view.gone], [b.now().you, [ann]]);
    rooms.leave(code, 'ben');
    assert.equal(b.now(), 'end');
    assert.throws(() => rooms.join(code, 'ann', { name: 'Ann' }), { status: 404 });
  });
  it('gives people time to come back, then lets them go', () => {
    const { code, a, b } = pair();
    a.stop();
    time += LIMITS.awayMs - 1; rooms.sweep();
    assert.equal(b.now().players.length, 2);
    time += 2; rooms.sweep();
    assert.deepEqual([b.now().players.map((p) => p.name), b.now().host], [['Ben'], b.now().you]);
    b.stop();
    time += LIMITS.emptyMs + 1; rooms.sweep();
    assert.equal(rooms.count(), 0);
    assert.ok(code);
  });
  it('lists only lobbies whose host said so', () => {
    const { code } = pair();
    assert.equal(rooms.listed().length, 0);
    rooms.change(code, 'ann', { listed: true });
    assert.deepEqual(rooms.listed(), [{ code, game: 'tiny', host: 'Ann', players: 2, max: 3, playing: false }]);
  });
});

it('every game on the menu has what the lobby needs', () => {
  for (const [id, game] of games) {
    assert.equal(game.id, id);
    assert.match(id, /^[a-z0-9-]+$/);
    for (const part of ['start', 'act', 'timeUp', 'leave', 'view']) assert.equal(typeof game[part], 'function', `${id}.${part}`);
    for (const s of game.settings) assert.ok(s.options ? s.options.some(([v]) => v === s.default) : typeof s.default === 'boolean', `${id}: ${s.id}`);
  }
});

describe('the web side', () => {
  let server;
  let site;
  let rooms;
  before(async () => {
    rooms = makeRooms({ games, tools: { dictionary: { find: () => [], starting: () => [] } } });
    server = createApp({ rooms, games });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    site = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => { rooms.stop(); server.close(); server.closeAllConnections(); });
  const person = async () => (await fetch(`${site}/api/menu`)).headers.get('set-cookie').split(';')[0];
  const post = (path, cookie, body, origin = site) => fetch(site + path, { method: 'POST', headers: { cookie, origin }, body: JSON.stringify(body) });

  it('serves pages and each game’s page half, and nothing else', async () => {
    for (const path of ['/', '/ABCDE', '/app.js', '/kana.js', '/games/shiritori/client.js', ...[...games.keys()].map((id) => `/games/${id}/page/logo.svg`), '/games/hanko/page/style.css', '/games/hanko/page/dela-kanji.woff2', '/healthz']) assert.equal((await fetch(site + path)).status, 200, path);
    for (const path of ['/games/shiritori/game.js', '/games/hanko/words.js', '/games/hanko/page/words.js', '/games/hanko/page/..%2fwords.js', '/games/nope/page/style.css', '/games/nope/client.js', '/%2e%2e/package.json', '/..%2fserver%2fapp.js', '/nope.js', '/%zz']) assert.equal((await fetch(site + path)).status, 404, path);
  });
  it('sends a file once, and after that only says it hasn’t changed', async () => {
    for (const path of ['/', '/app.js', '/games/hanko/page/style.css']) {
      const first = await fetch(site + path);
      const tag = first.headers.get('etag');
      assert.ok(tag && (await first.text()).length > 0, path);
      for (const had of [tag, `W/${tag}`, `"other", ${tag}`]) {
        const again = await fetch(site + path, { headers: { 'if-none-match': had } });
        assert.deepEqual([again.status, await again.text(), again.headers.get('cache-control')], [304, '', 'no-cache'], path);
        assert.ok(again.headers.get('content-security-policy'));
      }
      assert.equal((await fetch(site + path, { headers: { 'if-none-match': '"old"' } })).status, 200, path);
    }
  });
  it('keeps a browser’s cookie, and marks it secure behind https', async () => {
    const cookie = await person();
    const again = await fetch(`${site}/api/menu`, { headers: { cookie, 'x-forwarded-proto': 'https' } });
    assert.ok(again.headers.get('set-cookie').startsWith(cookie));
    assert.match(again.headers.get('set-cookie'), /HttpOnly.*Secure/);
  });
  it('refuses other sites, strangers and nonsense', async () => {
    const cookie = await person();
    assert.equal((await post('/api/rooms', cookie, { game: 'shiritori', name: 'A' }, 'https://evil.example')).status, 403);
    assert.equal((await post('/api/rooms', '', { game: 'shiritori', name: 'A' })).status, 403);
    assert.equal((await post('/api/rooms', cookie, { game: 'nope', name: 'A' })).status, 400);
    assert.equal((await post('/api/rooms', cookie, [1])).status, 400);
    assert.equal((await post('/api/rooms', cookie, { name: 'x'.repeat(5000) })).status, 413);
    assert.equal((await post('/api/rooms/ZZZZZ/sweep', cookie, {})).status, 404);
    assert.equal((await fetch(`${site}/api/rooms/ZZZZZ/events`)).status, 404);
  });
  it('sends live updates', async () => {
    const [ann, ben] = [await person(), await person()];
    const { code } = await (await post('/api/rooms', ann, { game: 'shiritori', name: 'Ann' })).json();
    const events = await fetch(`${site}/api/rooms/${code}/events`, { headers: { cookie: ann } });
    const reader = events.body.pipeThrough(new TextDecoderStream()).getReader();
    let text = '';
    const until = async (what) => { while (!text.includes(what)) text += (await reader.read()).value; };
    await until('"Ann"');
    await post(`/api/rooms/${code}/join`, ben, { name: 'Ben' });
    await until('"Ben"');
    await reader.cancel();
  });
});
