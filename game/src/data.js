// EMBERLINE data: the valley, its lakes and towns, the 12 sorties in 4 fire
// fronts (3 stages each = 36 stages), 3 bombers, 16 refits and 24 feats.
// Every count in the entry title is counted from these tables at runtime.

export const LAKES = [
  { name: 'Mirror Lake', x: -2600, y: -1400, r: 1500 },
  { name: 'Coldwater', x: 3400, y: -2600, r: 1300 },
  { name: 'Slate Tarn', x: -4200, y: 2600, r: 1150 },
  { name: 'Ember Reservoir', x: 900, y: 1500, r: 1050 },
  { name: 'North Fen', x: 5200, y: 3800, r: 1400 },
  { name: 'Pale Lake', x: -800, y: 6200, r: 1250 },
];

export const TOWNS = [
  { name: 'Pinefall', x: 0, y: 0 },
  { name: 'Kettle Creek', x: 2600, y: 900 },
  { name: 'Lowmarsh', x: -3200, y: 800 },
  { name: 'Tarnwick', x: 1400, y: 4600 },
  { name: 'Ashford Row', x: -1800, y: -3600 },
];

export const STRIP = { name: 'Pinefall Strip 09/27', x: 0, y: -700, heading: 90, length: 2600 };

// 4 fire fronts x 3 sorties. Each sortie has 3 stages: the objective chain
// the pilot flies (scoop / drop / rescue / supply / return, in some order).
export const FRONTS = [
  { name: 'FRONT I · KETTLE RIDGE', color: '#ff7a2f' },
  { name: 'FRONT II · SLATE TARN', color: '#ffb02f' },
  { name: 'FRONT III · NORTH FEN', color: '#ff4d2f' },
  { name: 'FRONT IV · THE LONG NIGHT', color: '#c94dff' },
];

// drops: water loads that must land on the fire. wind: knots across the ridge.
// heat: hull damage rate inside the smoke column. fuel: litres at launch.
export const SORTIES = [
  { name: 'First Smoke over Kettle', front: 0, fire: [2300, 1500], drops: 2, wind: 6, heat: 0.5, fuel: 900, time: 420, pay: 300, brief: 'A lightning strike on Kettle Ridge. Scoop Mirror Lake, douse the crown fire, come home.', stages: ['Scoop a full tank', 'Douse the crown fire', 'Land at Pinefall'] },
  { name: 'Creekside Cottages', front: 0, fire: [2900, 500], drops: 3, wind: 9, heat: 0.7, fuel: 850, time: 420, pay: 380, brief: 'Fire is walking toward the Kettle Creek cottages. A wet line stops it cold.', stages: ['Scoop Coldwater', 'Lay a wet line', 'Land at Pinefall'] },
  { name: 'The Sawmill Yard', front: 0, fire: [1800, 2300], drops: 3, wind: 12, heat: 0.9, fuel: 800, time: 400, pay: 460, brief: 'Log stacks are torching one by one. Precision drops, no wasted loads.', stages: ['Scoop the Reservoir', 'Save the log stacks', 'Land at Pinefall'] },
  { name: 'Tarnwick Chimneys', front: 1, fire: [1100, 4200], drops: 3, wind: 10, heat: 0.8, fuel: 820, time: 430, pay: 520, brief: 'Embers are landing on Tarnwick roofs. Cool the ridge above town first.', stages: ['Scoop Pale Lake', 'Cool the ridge', 'Land at Pinefall'] },
  { name: 'Slate Tarn Blowup', front: 1, fire: [-3800, 3200], drops: 4, wind: 15, heat: 1.1, fuel: 780, time: 440, pay: 620, brief: 'The tarn fire blew up at noon. Watch the rotor off the cliff.', stages: ['Scoop Slate Tarn', 'Beat the blowup back', 'Land at Pinefall'] },
  { name: 'Lowmarsh Evacuation', front: 1, fire: [-2900, 1200], drops: 4, wind: 13, heat: 1.0, fuel: 760, time: 430, pay: 700, brief: 'Hold the fire off the Lowmarsh road until the last bus is out.', stages: ['Scoop Mirror Lake', 'Hold the road open', 'Land at Pinefall'] },
  { name: 'North Fen Peat Fire', front: 2, fire: [4800, 3200], drops: 4, wind: 14, heat: 1.2, fuel: 740, time: 460, pay: 800, brief: 'Peat burns underground and pops up behind you. Soak it deep, soak it twice.', stages: ['Scoop North Fen', 'Drown the peat', 'Land at Pinefall'] },
  { name: 'Two Heads, One Tank', front: 2, fire: [4200, 4600], drops: 5, wind: 17, heat: 1.3, fuel: 720, time: 470, pay: 920, brief: 'The front split in two. Alternate heads or the one you ignore wins.', stages: ['Scoop North Fen', 'Split the two heads', 'Land at Pinefall'] },
  { name: 'The Glasshouse Ridge', front: 2, fire: [600, 5600], drops: 5, wind: 16, heat: 1.4, fuel: 700, time: 470, pay: 1040, brief: 'Glasshouse Ridge is a chimney. Climb out on the lee side or not at all.', stages: ['Scoop Pale Lake', 'Break the chimney', 'Land at Pinefall'] },
  { name: 'Dusk Patrol', front: 3, fire: [-1400, -3000], drops: 5, wind: 15, heat: 1.4, fuel: 700, time: 480, pay: 1180, brief: 'Last light over Ashford Row. The fire shows its whole hand at dusk — use it.', stages: ['Scoop Mirror Lake', 'Read the dusk fire', 'Land at Pinefall'] },
  { name: 'Ember Rain', front: 3, fire: [2400, -1800], drops: 6, wind: 19, heat: 1.6, fuel: 680, time: 500, pay: 1340, brief: 'Ember rain a kilometre ahead of the front. Spot fires everywhere; be everywhere.', stages: ['Scoop Coldwater', 'Kill the spot fires', 'Land at Pinefall'] },
  { name: 'The Long Night', front: 3, fire: [0, 3400], drops: 7, wind: 22, heat: 1.8, fuel: 660, time: 540, pay: 1600, brief: 'One bomber, one valley, one night. One tank at a time between Pinefall and the ash.', stages: ['Scoop the Reservoir', 'Hold the valley', 'Land at Pinefall'] },
];

export const BOMBERS = [
  { name: 'Kestrel K-2 "Bucket"', desc: 'Twin-prop amphibian, honest and slow.', tank: 3000, cruise: 118, climb: 9, hull: 100, scoop: 1.0, price: 0, paint: '#f2b234', trim: '#b7332c' },
  { name: 'Heron H-5 "Longshanks"', desc: 'Bigger tank, thirstier engines.', tank: 4600, cruise: 128, climb: 10, hull: 115, scoop: 1.15, price: 1800, paint: '#e8e3d5', trim: '#17617a' },
  { name: 'Albatross A-9 "Deluge"', desc: 'A flying reservoir with wings.', tank: 6400, cruise: 136, climb: 11, hull: 135, scoop: 1.3, price: 4200, paint: '#2e7d6b', trim: '#f2b234' },
];

// 16 refits: 4 systems x 4 marks. fx keys feed the sim directly.
export const REFITS = [
  { sys: 'TANK', name: 'Baffled Tank', fx: { tank: 500 }, price: 220 },
  { sys: 'TANK', name: 'Twin Doors', fx: { drop: 0.15 }, price: 340 },
  { sys: 'TANK', name: 'Foam Injector', fx: { drop: 0.25 }, price: 560 },
  { sys: 'TANK', name: 'Belly Reservoir', fx: { tank: 900 }, price: 820 },
  { sys: 'ENGINE', name: 'Turbo Props', fx: { cruise: 6 }, price: 300 },
  { sys: 'ENGINE', name: 'Water Injection', fx: { climb: 2 }, price: 420 },
  { sys: 'ENGINE', name: 'Feathering Hubs', fx: { burn: -0.12 }, price: 500 },
  { sys: 'ENGINE', name: 'Ridge Turbos', fx: { cruise: 8, climb: 2 }, price: 900 },
  { sys: 'HULL', name: 'Heat Shields', fx: { heat: -0.25 }, price: 280 },
  { sys: 'HULL', name: 'Armoured Belly', fx: { hull: 20 }, price: 460 },
  { sys: 'HULL', name: 'Smoke Filters', fx: { heat: -0.3 }, price: 640 },
  { sys: 'HULL', name: 'Fireproof Dope', fx: { hull: 25, heat: -0.2 }, price: 980 },
  { sys: 'GEAR', name: 'Scoop Probes', fx: { scoop: 0.25 }, price: 260 },
  { sys: 'GEAR', name: 'Thermal Sight', fx: { drop: 0.15 }, price: 480 },
  { sys: 'GEAR', name: 'Gust Damper', fx: { gust: -0.4 }, price: 620 },
  { sys: 'GEAR', name: 'Night Rig', fx: { drop: 0.2, scoop: 0.2 }, price: 860 },
];

// 24 feats, checked against career counters after every sortie.
export const FEATS = [
  ['First Scoop', 'Fill the tank on a lake run', c => c.scoops >= 1],
  ['First Douse', 'Land a load on a fire', c => c.douses >= 1],
  ['Wet Line', 'Douse 5 loads in one sortie', c => c.bestDouses >= 5],
  ['Lake Rat', 'Scoop 25 times', c => c.scoops >= 25],
  ['Rainmaker', 'Douse 40 loads', c => c.douses >= 40],
  ['Deluge', 'Douse 100 loads', c => c.douses >= 100],
  ['Home Safe', 'Land after a sortie', c => c.landings >= 1],
  ['Greased It', 'Land with 90+ hull', c => c.bestHull >= 90],
  ['On Fumes', 'Land with under 60 litres', c => c.fumes >= 1],
  ['Front I Cleared', 'Finish the Kettle Ridge front', c => c.fronts[0] >= 3],
  ['Front II Cleared', 'Finish the Slate Tarn front', c => c.fronts[1] >= 3],
  ['Front III Cleared', 'Finish the North Fen front', c => c.fronts[2] >= 3],
  ['The Long Night', 'Finish the final front', c => c.fronts[3] >= 3],
  ['Seasoned', 'Fly 10 sorties', c => c.sorties >= 10],
  ['Old Hand', 'Fly 30 sorties', c => c.sorties >= 30],
  ['Legend of the Valley', 'Fly 60 sorties', c => c.sorties >= 60],
  ['Refitted', 'Buy a refit', c => c.refits >= 1],
  ['Hangar Queen', 'Own 8 refits', c => c.refits >= 8],
  ['Full Rig', 'Own all 16 refits', c => c.refits >= 16],
  ['Second Bird', 'Own 2 bombers', c => c.bombers >= 2],
  ['Full Flight Line', 'Own all 3 bombers', c => c.bombers >= 3],
  ['Bullseye', 'Score a 95+ accuracy drop', c => c.bestAcc >= 95],
  ['Sharpshooter', 'Average 80+ drop accuracy', c => c.douses >= 10 && c.accSum / c.douses >= 80],
  ['Unburned', 'Finish a sortie at 100 hull', c => c.bestHull >= 100],
];

export const COUNTS = {
  sorties: SORTIES.length,
  stages: SORTIES.reduce((n, s) => n + s.stages.length, 0),
  fronts: FRONTS.length,
  bombers: BOMBERS.length,
  refits: REFITS.length,
  feats: FEATS.length,
  lakes: LAKES.length,
  towns: TOWNS.length,
};
