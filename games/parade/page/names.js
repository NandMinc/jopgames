// Names and descriptions, for the rules and the page. What a charm does is in game.js.
export const AREAS = [{ name: 'The forest' }, { name: 'The empty village' }, { name: 'The mountain' }];
/** What a word does. `go` is on the button that casts it. */
export const TYPES = {
  strike: { sign: '攻', name: 'Strike', go: 'Strike' }, guard: { sign: '守', name: 'Guard', go: 'Guard' }, heal: { sign: '癒', name: 'Heal', go: 'Heal' }, shrine: { sign: '試', name: 'Shrine', go: 'Answer' },
};

/** `rare` ones come from strong yokai and shrines. `types` is for people who type their answers, since it would give the answer to those who choose. */
export const CHARMS = {
  brush: { sign: '筆', name: 'Brush', about: 'Your strikes do 2 more.' },
  shield: { sign: '盾', name: 'Shield', about: 'Your guards block 3 more.' },
  tea: { sign: '茶', name: 'Tea', about: 'Your heals give 2 more, and you get 2 as well.' },
  rice: { sign: '米', name: 'Rice', about: '8 more health, right now and for good.' },
  salt: { sign: '塩', name: 'Salt', about: 'Lifting a curse also does 5 damage.' },
  drum: { sign: '鼓', name: 'Drum', about: 'When everyone gets their word, 4 more damage.', party: true },
  flute: { sign: '笛', name: 'Flute', about: 'Each word right in a row makes your strikes 1 stronger, up to 4.' },
  bath: { sign: '湯', name: 'Hot spring', about: 'You heal 5 after every fight.' },
  bell: { sign: '鈴', name: 'Bell', about: 'Your first miss in each fight brings no curse.' },
  lantern: { sign: '灯', name: 'Lantern', about: 'Shows the first kana of your words.', choose: 'Takes away one wrong answer.' },
  book: { sign: '本', name: 'Dictionary', about: 'Shows what your words mean.', types: true },
  mask: { sign: '面', name: 'Fox mask', about: 'One more word to choose from.', rare: true },
  blade: { sign: '刀', name: 'Blade', about: 'Your three-star strikes do 5 more.', rare: true },
  mirror: { sign: '鏡', name: 'Mirror', about: 'Your guards also do 4 damage.', rare: true },
  turtle: { sign: '亀', name: 'Turtle', about: 'Every blow to you does 2 less.', rare: true },
  thread: { sign: '糸', name: 'Red thread', about: 'Your heals reach everyone, at half strength.', rare: true, party: true },
};

/** What a stop on the way is. */
export const STOPS = {
  fight: { sign: '戦', name: 'Yokai', about: 'Win, and everyone picks a charm.' },
  elite: { sign: '強', name: 'Strong yokai', about: 'A harder fight, for a rare charm.' },
  shrine: { sign: '試', name: 'Shrine', about: 'Everyone reads one hard word. Right: a rare charm. Wrong: lose 5 health.' },
  rest: { sign: '休', name: 'Rest', about: 'Everyone heals half their health, and curses are lifted.' },
  boss: { sign: '主', name: 'Lord of the night', about: 'The way on is through here.' },
};
