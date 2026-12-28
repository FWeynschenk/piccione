// Everything you tune: regions, levels, upgrades, hats.
export const REGIONS = [
  { id: 'venezia', name: 'Venezia', boss: 'Il Gabbiano', bossText: 'A gull the size of a rowing boat. It steals chips for a living.', hp: 150, stars: 9 },
  { id: 'murano', name: 'Murano', boss: 'Gatto di Vetro', bossText: 'A cat blown from glass. Heavy hits crack it.', hp: 420, stars: 24 },
  { id: 'firenze', name: 'Firenze', boss: 'Il Porcellino', bossText: 'The bronze boar has left its fountain.', hp: 950, stars: 39 },
  { id: 'roma', name: 'Roma', boss: 'Nerone', bossText: 'A marble emperor. He does not like pigeons.', hp: 1600, stars: 56 },
];
// goal: far (reach n metres), smash, eat, land (on the cake at n metres), boss
const L = (r, goal, extra, mix = {}, o = {}) => ({ r, goal, extra, mix, ...o }), g = (t, n) => ({ t, n });
export const LEVELS = [
  L(0, g('far', 110), [g('eat', 3), g('coins', 12)], { gull: 0, line: 0, sing: 0 }),
  L(0, g('far', 190), [g('perfect', 1), g('smash', 5)], { gull: 0, line: 0 }),
  L(0, g('smash', 14), [g('sing', 1), g('eat', 6)], { prop: 3, gull: 0 }),
  L(0, g('land', 210), [g('coins', 30), g('skip', 2)], { gull: 0 }),
  L(0, g('far', 340), [g('sing', 3), g('gull', 1)], { sing: 1.6 }),
  L(0, g('eat', 18), [g('line', 1), g('perfect', 1)], { crumb: 3 }),
  L(0, g('far', 420), [g('smash', 20), g('under', 1)], {}),
  L(0, g('boss'), [g('gull', 2), g('perfect', 2)], { gull: 1.4, prop: 0.4 }),

  L(1, g('far', 620), [g('eat', 20), g('coins', 70)], {}),
  L(1, g('smash', 36), [g('sing', 3), g('gull', 2)], { prop: 4 }),
  L(1, g('land', 520), [g('perfect', 1), g('pal', 2)], { pal: 2 }),
  L(1, g('far', 1000), [g('line', 3), g('smash', 30)], { line: 2.4 }),
  L(1, g('eat', 50), [g('under', 2), g('coins', 110)], { crumb: 3 }),
  L(1, g('land', 820), [g('gull', 4), g('sing', 4)], { gull: 1.8 }),
  L(1, g('far', 1400), [g('pal', 4), g('smash', 50)], {}),
  L(1, g('boss'), [g('sing', 4), g('perfect', 2)], { prop: 0.4 }),

  L(2, g('far', 1700), [g('coins', 170), g('eat', 40)], {}),
  L(2, g('smash', 55), [g('under', 2), g('gull', 4)], { prop: 4 }),
  L(2, g('land', 1000), [g('line', 3), g('perfect', 1)], {}),
  L(2, g('far', 2000), [g('sing', 7), g('pal', 5)], { sing: 1.6 }),
  L(2, g('eat', 85), [g('smash', 50), g('coins', 190)], { crumb: 3 }),
  L(2, g('land', 1500), [g('gull', 6), g('under', 3)], { gull: 1.8 }),
  L(2, g('far', 2400), [g('line', 6), g('smash', 90)], {}),
  L(2, g('boss'), [g('pal', 4), g('perfect', 3)], { prop: 0.4 }),

  L(3, g('far', 2800), [g('eat', 70), g('coins', 280)], {}),
  L(3, g('smash', 85), [g('sing', 7), g('gull', 6)], { prop: 4.5 }),
  L(3, g('land', 1700), [g('perfect', 1), g('under', 4)], {}),
  L(3, g('far', 3200), [g('pal', 8), g('line', 6)], { pal: 1.8 }),
  L(3, g('eat', 115), [g('smash', 100), g('coins', 330)], { crumb: 3 }),
  L(3, g('land', 2400), [g('gull', 8), g('sing', 10)], { gull: 1.8 }),
  L(3, g('far', 3200), [g('smash', 150), g('under', 6)], {}),
  L(3, g('boss'), [g('pal', 6), g('perfect', 3)], { prop: 0.4 }),
].map((l, i) => ({ ...l, i, n: i % 8 + 1 }));
export const GOAL = {
  far: n => `Fly ${n}\u00a0m`, smash: n => `Smash ${n} things`, eat: n => `Eat ${n} pieces of bread`, land: n => `Land on the cake at ${n}\u00a0m`, boss: (n, r) => `Knock out ${REGIONS[r].boss}`, coins: n => `Grab ${n} coins`,
  perfect: n => n > 1 ? `${n} perfect hits` : 'One perfect hit', sing: n => n > 1 ? `Get thrown by ${n} singers` : 'Get thrown by a singer', skip: n => `Skip off the water ${n} times`, gull: n => n > 1 ? `Slam ${n} gulls` : 'Slam a gull', line: n => n > 1 ? `Ride ${n} washing lines` : 'Ride a washing line', under: n => n > 1 ? `Dive under ${n} bridges` : 'Dive under a bridge', pal: n => `Get kicked by ${n} friends`,
};
// how to do it, in one or two sentences. slam: what the player does to slam, tap: what he does to hit
export const HOW = {
  far: () => 'Fly through the gate with the bell. Land on parasols to stay in the air.',
  smash: ({ slam }) => `Crash into the stacks on the rafts. Every piece counts, and slamming (${slam}) breaks more.`,
  eat: () => 'Steer through the floating bread. Parasols throw you right into it.',
  land: ({ slam }) => `A giant cake floats there. When an arrow shows above it, slam (${slam}) to drop onto it. Don't fly past!`,
  boss: ({ slam }) => `Fly into him: every hit empties his red bar. Fast hits and slams (${slam}) hurt him most. You get 3 shots before he recovers.`,
  coins: () => 'Steer through them.', perfect: ({ tap }) => `At the start, ${tap} when the white ring meets the gold ring.`, sing: () => 'Fly low over the singers on the rafts.', skip: () => 'Touch the water while you are still fast.',
  gull: ({ slam }) => `Hit them while you slam (${slam}) or drink espresso.`, line: () => 'Fly into the washing above the canal.', under: () => 'Go through the arch, not over it.', pal: () => 'Touch the pink pigeons on the poles. They need the Gang upgrade.',
};
// at: levels finished before it can be bought
export const UPS = [
  { id: 'oar', name: 'Oar', text: 'Hits you harder.', max: 14, cost: 30, mul: 1.5, at: 0, val: l => `${Math.round(26 + 3.3 * l)} m/s` },
  { id: 'belly', name: 'Belly', text: 'Bounces higher, skips farther.', max: 10, cost: 40, mul: 1.6, at: 0, val: l => `+${l * 8}%` },
  { id: 'wings', name: 'Wings', text: 'More flaps per shot.', max: 6, cost: 60, mul: 2.1, at: 1, val: l => `${1 + l} flap${l ? 's' : ''}` },
  { id: 'purse', name: 'Purse', text: 'Every coin counts for more.', max: 8, cost: 80, mul: 1.8, at: 2, val: l => `+${l * 15}%` },
  { id: 'oil', name: 'Olive oil', text: 'Slips through the air.', max: 8, cost: 70, mul: 1.7, at: 3, val: l => `-${Math.round((1 - 0.88 ** l) * 100)}% drag` },
  { id: 'coffee', name: 'Espresso', text: 'A burst of speed when you need it.', max: 6, cost: 120, mul: 1.95, at: 4, val: l => l ? `${Math.ceil(l / 2)} cup${l > 2 ? 's' : ''}, +${14 + 3 * l} m/s` : 'No cups' },
  { id: 'swing', name: 'Timing', text: 'A wider gold ring.', max: 5, cost: 110, mul: 1.9, at: 5, val: l => `+${l * 25}%` },
  { id: 'beak', name: 'Greed', text: 'Reach coins and bread from farther away.', max: 6, cost: 130, mul: 1.8, at: 5, val: l => `${(1.8 + 0.7 * l).toFixed(1)} m` },
  { id: 'gang', name: 'Gang', text: 'Friends on the poles kick you on.', max: 6, cost: 220, mul: 1.85, at: 8, val: l => l ? `+${8 + 2.5 * l} m/s` : 'No friends' },
  { id: 'bread', name: 'Appetite', text: 'Bread makes you heavier. Heavy hits harder and slows down less.', max: 8, cost: 260, mul: 1.75, at: 10, val: l => `+${2 + l}% per piece` },
];
export const price = (u, l) => Math.round(u.cost * u.mul ** l / 5) * 5;
export const HATS = [
  { id: 'none', name: 'No hat', text: 'Just feathers.', how: '' },
  { id: 'straw', name: 'Gondolier', text: '10% more coins.', how: 'Finish 2 levels', ok: s => s.done >= 2 },
  { id: 'chef', name: 'Chef', text: 'Bread counts double.', how: 'Earn 9 stars', ok: s => s.stars >= 9 },
  { id: 'mask', name: 'Carnival', text: 'Gulls bounce off you.', how: 'Beat Il Gabbiano', ok: s => s.boss(0) },
  { id: 'diva', name: 'Diva', text: 'Singers throw you 30% harder.', how: 'Earn 22 stars', ok: s => s.stars >= 22 },
  { id: 'glass', name: 'Glass crown', text: 'Smashing pays double.', how: 'Beat Gatto di Vetro', ok: s => s.boss(1) },
  { id: 'moka', name: 'Moka pot', text: 'One extra espresso.', how: 'Earn 40 stars', ok: s => s.stars >= 40 },
  { id: 'prop', name: 'Propeller', text: 'Two extra flaps.', how: 'Fly 1500 m in an endless canal', ok: s => s.far >= 1500 },
  { id: 'laurel', name: 'Laurel', text: 'Perfect hits are 12% harder.', how: 'Beat Il Porcellino', ok: s => s.boss(2) },
  { id: 'crown', name: 'King of pigeons', text: 'The first two times you hit water, you bounce back up.', how: 'Beat Nerone', ok: s => s.boss(3) },
];
