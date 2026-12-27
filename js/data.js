// All the numbers and names you might want to change live in this file.
const INK = '#2a1a4a';
const STORE = (() => { try { localStorage.vhTest = '1'; return localStorage; } catch (e) { return {}; } })(); // still plays if the browser blocks saving

const HEROES = {
  jett:   { name: 'Jett',          tag: 'The cool one',        perk: 'Runs faster than anybody else',            speed: 1.15 },
  anna:   { name: 'Anna',          tag: 'Stomp champion',      perk: 'Mega stomp also hits everything close by', jump: 1.12, shock: 1 },
  hermon: { name: 'Hermon',        tag: 'Turbo tinkerer',      perk: 'His souped-up vacuum reaches further',     range: 1.25 },
  peel:   { name: 'Sir Peel',      tag: 'Knight and banana',   perk: 'Armour gives two extra hearts',            hearts: 2 },
  blorp:  { name: 'Blorp',         tag: 'Lost alien',          perk: 'Alien tech makes the battery last longer', drain: 0.8 },
  kiki:   { name: 'Kiki',          tag: 'Ninja',               perk: 'Light feet: hit only half as often',       dodge: 0.5 },
  rex:    { name: 'Rex',           tag: 'Kid in a dino suit',  perk: 'Stomps scare toys and pets away for longer', scare: 1.8 },
  luna:   { name: 'Luna',          tag: 'Witch without broom', perk: 'Floats down slowly after every jump',      float: 0.6 },
  sock:   { name: 'Captain Sock',  tag: 'Sock puppet pirate',  perk: 'Finds more batteries and hearts',          luck: 2 },
  dabao:  { name: 'DaBao',         tag: 'Bear fan',            perk: 'Bear power! Recharges twice as fast',      charge: 2 },
};

// power: compared with how dirty a mess is (1 to 5). suck: cleaning per second. drain: battery % per second.
const VACS = {
  v16: { name: 'Dyson V16', power: 5, suck: 60, drain: 17, range: 165, color: '#ff5a3c', dark: '#b52f1a', blurb: 'Eats anything in a blink. Keep an eye on the battery!' },
  v12: { name: 'Dyson V12', power: 3, suck: 43, drain: 6,    range: 150, color: '#8a5cff', dark: '#5426c4', blurb: 'A bit of everything. Great for a first game.' },
  v8:  { name: 'Dyson V8',  power: 2, suck: 32, drain: 2.6,  range: 140, color: '#22b8e6', dark: '#0f7a9e', blurb: 'Runs and runs. Slow on the really gross stuff.' },
};

// lvl: dirtiness 1 to 5. hp: how much cleaning it takes.
const MESS = {
  dust:     { name: 'Dust',            lvl: 1, hp: 6,  r: 18 },
  crumbs:   { name: 'Crumbs',          lvl: 1, hp: 8,  r: 18 },
  moondust: { name: 'Moon dust',       lvl: 1, hp: 8,  r: 20 },
  leaves:   { name: 'Old leaves',      lvl: 1, hp: 8,  r: 20 },
  paper:    { name: 'Paper ball',      lvl: 2, hp: 14, r: 17 },
  mud:      { name: 'Muddy paws',      lvl: 2, hp: 12, r: 20 },
  hairball: { name: 'Hairball',        lvl: 2, hp: 14, r: 16 },
  peel:     { name: 'Banana peel',     lvl: 2, hp: 18, r: 19 },
  sock:     { name: 'Dirty sock',      lvl: 3, hp: 28, r: 21 },
  undies:   { name: 'Stinky undies',   lvl: 3, hp: 32, r: 22 },
  pizza:    { name: 'Old pizza',       lvl: 3, hp: 32, r: 22 },
  spill:    { name: 'Juice spill',     lvl: 3, hp: 34, r: 28 },
  sandwich: { name: 'Mouldy sandwich', lvl: 4, hp: 48, r: 22 },
  slime:    { name: 'Mystery slime',   lvl: 4, hp: 54, r: 28 },
  bin:      { name: 'Waste bin',       lvl: 5, hp: 85, r: 30 },
};

const DIFFS = {
  easy:   { name: 'Easy',   time: 1.5,  foes: 0.6, speed: 0.75, hearts: 7 },
  normal: { name: 'Normal', time: 1,    foes: 1,   speed: 1,    hearts: 5 },
  wild:   { name: 'Wild',   time: 0.8,  foes: 1.6, speed: 1.2,  hearts: 4 },
};

// f: furniture as [type, x, y, width, depth]. Everything is in pixels from the room's top left corner.
const ROOMS = {
  dad: {
    name: "Daddy's room", W: 2200, H: 1500, time: 170, song: 'dad',
    floor: 'wood', c1: '#c98f5a', c2: '#bd8350', wall: '#3f6fb5', wall2: '#37639f', trim: '#f4e9d4', dock: [1100, 760],
    rugs: [['round', 1100, 760, 270, '#f2b632', '#ffd873'], ['rect', 1560, 980, 420, 300, '#d9485f', '#f07a8c']],
    f: [['wardrobe', 150, 165, 300, 90], ['bookshelf', 480, 165, 230, 70], ['nightstand', 830, 175, 80, 70], ['bed', 930, 165, 330, 330], ['nightstand', 1280, 175, 80, 70],
        ['desk', 1620, 175, 330, 110], ['chair', 1745, 340, 80, 60], ['armchair', 230, 640, 150, 120], ['plant', 90, 900, 70, 60], ['basket', 560, 560, 110, 80],
        ['treadmill', 1680, 1060, 180, 150], ['sofa', 560, 1010, 340, 120], ['tvstand', 580, 1330, 300, 70], ['plant', 2060, 190, 70, 60], ['guitar', 2010, 640, 90, 50], ['boxes', 1180, 1190, 150, 110]],
    mess: { dust: 9, paper: 6, sock: 8, undies: 4, crumbs: 4, sandwich: 2, bin: 2 }, foes: { robot: 1, brick: 3, dog: 1, cat: 1, mom: 1 },
  },
  play: {
    name: 'Kids playroom', W: 2400, H: 1650, time: 190, song: 'play',
    floor: 'foam', c1: '#7fd6c2', c2: '#8fe0cd', wall: '#ff9ec4', wall2: '#f88db8', trim: '#fff6d8', dock: [1200, 880],
    rugs: [['round', 1200, 880, 300, '#ffd23f', '#ff7a59'], ['rect', 300, 1130, 460, 300, '#6d7bff', '#9aa4ff']],
    f: [['toybox', 170, 180, 250, 100], ['bookshelf', 470, 165, 260, 70], ['tent', 1850, 230, 300, 220], ['ballpit', 1650, 1120, 420, 270], ['slide', 560, 620, 150, 260],
        ['kidtable', 1240, 330, 240, 150], ['blocks', 940, 200, 130, 80], ['easel', 200, 700, 120, 60], ['teddy', 1560, 640, 150, 100], ['dollhouse', 2150, 760, 170, 110],
        ['toybox', 930, 1290, 230, 100], ['plant', 90, 1490, 70, 60], ['drum', 1370, 1400, 120, 90]],
    mess: { dust: 6, crumbs: 8, paper: 9, sock: 7, spill: 4, slime: 3, peel: 3, bin: 1 }, foes: { robot: 2, car: 2, brick: 7, cat: 1, dog: 1 },
  },
  living: {
    name: 'Living room', W: 2600, H: 1700, time: 210, song: 'living',
    floor: 'wood', c1: '#d9a066', c2: '#cf945a', wall: '#2f9c8f', wall2: '#288a7e', trim: '#fff2d9', dock: [1300, 1240],
    rugs: [['rect', 880, 520, 840, 500, '#e4572e', '#ff8a5c'], ['round', 2130, 1230, 230, '#5b6ee1', '#8c9bff']],
    f: [['tvstand', 1060, 170, 480, 90], ['plant', 940, 180, 70, 60], ['plant', 1600, 180, 70, 60], ['sofa', 1060, 900, 480, 130], ['coffee', 1150, 620, 300, 130], ['armchair', 760, 640, 150, 130],
        ['armchair', 1700, 640, 150, 130], ['bookshelf', 170, 165, 300, 75], ['bookshelf', 510, 165, 230, 75], ['piano', 2080, 190, 320, 140], ['fishtank', 120, 720, 130, 180], ['table', 360, 1190, 360, 190],
        ['lamp', 1610, 960, 60, 50], ['basket', 2380, 760, 110, 80], ['armchair', 2060, 1140, 150, 130], ['tree', 2290, 1420, 150, 110], ['boxes', 830, 1450, 150, 110]],
    mess: { dust: 10, crumbs: 8, sock: 6, paper: 5, pizza: 5, spill: 4, peel: 2, undies: 2, bin: 3 }, foes: { dog: 2, cat: 1, robot: 1, brick: 4, car: 1, mom: 1 },
  },
  kitchen: {
    name: 'Kitchen', W: 2300, H: 1500, time: 205, song: 'kitchen',
    floor: 'tile', c1: '#f7f1e3', c2: '#a8dbe8', wall: '#f6b93b', wall2: '#eeac27', trim: '#ffffff', dock: [1150, 1060],
    rugs: [['rect', 960, 940, 380, 240, '#ea4f4f', '#ff8f7d']],
    f: [['fridge', 150, 165, 170, 110], ['counter', 330, 170, 330, 110], ['stove', 670, 170, 190, 110], ['sink', 870, 170, 330, 110], ['counter', 1210, 170, 280, 110], ['shelfjar', 1620, 170, 280, 80],
        ['island', 760, 590, 620, 170], ['table', 1690, 720, 340, 230], ['chair', 1590, 800, 70, 60], ['chair', 2070, 800, 70, 60], ['counter', 110, 620, 130, 420], ['basket', 420, 1180, 110, 80],
        ['plant', 2160, 190, 70, 60], ['boxes', 1800, 1240, 170, 110], ['highchair', 520, 730, 90, 80]],
    mess: { crumbs: 12, peel: 6, spill: 6, pizza: 5, sandwich: 4, slime: 2, dust: 3, bin: 3 }, foes: { cat: 2, dog: 1, mom: 1, car: 1, brick: 3 },
  },
  basement: {
    name: 'Basement', W: 2700, H: 1800, time: 270, song: 'basement',
    floor: 'concrete', c1: '#8d93a8', c2: '#858ba1', wall: '#5a4a78', wall2: '#50416c', trim: '#a99bc9', dock: [1350, 900],
    rugs: [['round', 1350, 900, 230, '#3dbb8a', '#7fe0b8']],
    f: [['washer', 170, 170, 150, 120], ['washer', 330, 170, 150, 120], ['shelfjar', 560, 170, 300, 80], ['boiler', 2360, 180, 180, 150], ['workbench', 1480, 175, 400, 110], ['wallv', 900, 150, 60, 420], ['wallv', 1780, 1220, 60, 540],
        ['wallv', 700, 1100, 420, 60], ['boxes', 200, 820, 170, 120], ['boxes', 460, 620, 150, 110], ['boxes', 2100, 760, 190, 130], ['bike', 2130, 1200, 200, 70], ['pingpong', 1950, 420, 330, 190],
        ['boxes', 230, 1420, 180, 120], ['sofa', 780, 1440, 340, 120], ['barrel', 1330, 420, 100, 80], ['barrel', 1450, 440, 100, 80], ['barrel', 2480, 1560, 100, 80], ['boxes', 1420, 1420, 150, 110]],
    mess: { dust: 14, sock: 7, slime: 7, sandwich: 4, undies: 4, paper: 5, hairball: 3, bin: 5 }, foes: { robot: 3, car: 2, cat: 2, dog: 1, brick: 4, mom: 1 },
  },
  moon: {
    name: 'Moon base', W: 2700, H: 1800, time: 270, song: 'moon', gravity: 0.5, needStars: 8,
    floor: 'moon', c1: '#b9b7d6', c2: '#a7a4c8', wall: '#17123a', wall2: '#120e30', trim: '#7a72b8', dock: [1350, 900],
    rugs: [],
    f: [['rocket', 420, 420, 200, 150], ['dome', 1900, 260, 360, 200], ['rock', 900, 420, 150, 100], ['rock', 1500, 400, 120, 80], ['rock', 260, 1050, 170, 110], ['solar', 780, 1180, 260, 130], ['solar', 1100, 1180, 260, 130],
        ['rover', 1850, 1000, 260, 150], ['rock', 2350, 760, 150, 100], ['rock', 1650, 1440, 180, 120], ['flag', 1250, 560, 50, 40], ['rock', 560, 1500, 140, 90], ['rock', 2300, 1400, 130, 90]],
    mess: { moondust: 14, slime: 9, sock: 6, pizza: 4, undies: 4, sandwich: 3, bin: 5 }, foes: { robot: 4, car: 2, dog: 1, cat: 1, mom: 1 },
  },
  // These two are only in Mission mode.
  park: {
    name: 'Outdoor playground', W: 2600, H: 1700, time: 230, song: 'park', mission: 1,
    floor: 'grass', c1: '#8fd45f', c2: '#84ca55', wall: '#8fdcff', wall2: '#5fb84a', trim: '#d9a868', dock: [1300, 940],
    rugs: [],
    f: [['oak', 120, 190, 150, 110], ['swings', 420, 230, 420, 90], ['oak', 1010, 180, 150, 110], ['climber', 1420, 240, 260, 190], ['bush', 1810, 185, 160, 70], ['oak', 2310, 190, 150, 110],
        ['slide', 250, 640, 150, 260], ['sandbox', 610, 690, 360, 230], ['roundabout', 1660, 640, 250, 170], ['seesaw', 2060, 500, 320, 70], ['bench', 1170, 560, 220, 70], ['icecream', 2230, 790, 190, 110],
        ['bush', 90, 1080, 160, 70], ['picnic', 330, 1250, 300, 150], ['springer', 860, 1200, 90, 60], ['springer', 1030, 1330, 90, 60], ['fountain', 1770, 1150, 270, 180], ['oak', 2330, 1190, 150, 110], ['bench', 1330, 1420, 220, 70], ['bush', 2120, 1520, 180, 70]],
    mess: { leaves: 12, paper: 6, mud: 5, peel: 5, crumbs: 4, sandwich: 3, spill: 4, sock: 3, bin: 3 }, foes: { dog: 1, cat: 1, mom: 1, car: 2, brick: 3 },
  },
  ship: {
    name: 'Space ship', W: 2700, H: 1700, time: 290, song: 'ship', gravity: 0.6, mission: 1,
    floor: 'metal', c1: '#aab4d0', c2: '#9fa9c7', wall: '#4a5590', wall2: '#3f4980', trim: '#6effd0', dock: [1350, 860],
    rugs: [['round', 1350, 860, 230, '#5b6ee1', '#7f8ff0']],
    f: [['pod', 150, 185, 130, 160], ['pod', 330, 185, 130, 160], ['pod', 510, 185, 130, 160], ['console', 960, 170, 780, 110], ['capchair', 1290, 390, 120, 90], ['tank', 1950, 175, 120, 100], ['tank', 2120, 175, 120, 100], ['crates', 2440, 200, 170, 120],
        ['reactor', 2170, 560, 230, 190], ['labtable', 520, 690, 360, 130], ['crates', 170, 880, 170, 120], ['garden', 330, 1290, 380, 130], ['bulk', 960, 1190, 60, 470], ['bulk', 1690, 1190, 60, 470], ['holo', 1960, 1120, 230, 150], ['crates', 1270, 1390, 170, 120], ['pod', 2420, 1290, 130, 160]],
    mess: { moondust: 13, slime: 8, pizza: 5, sock: 5, undies: 3, sandwich: 3, crumbs: 5, bin: 5 }, foes: { robot: 3, car: 2, cat: 1, dog: 1, mom: 1, brick: 2 },
  },
};

// Mission mode. shine: how clean the floor must be for the third star. tweak: changes to that difficulty for this mission. Winning one unlocks the next.
const MISSIONS = [
  { room: 'dad',  diff: 'easy',   level: 'Easy',   name: "Daddy's room",       shine: 50, goal: 'before Daddy gets home', late: 'Daddy is home!',      won: "Daddy's room is the tidiest room in the house." },
  { room: 'park', diff: 'normal', level: 'Medium', name: 'Outdoor playground', shine: 60, tweak: { hearts: 6 }, goal: 'before the kids arrive',  late: 'The kids are here!',  won: 'The playground is ready for everybody.' },
  { room: 'ship', diff: 'wild',   level: 'Hard',   name: 'Space ship',         shine: 85, tweak: { hearts: 6, foes: 1.2, time: .95 }, goal: 'before blast-off',        late: 'Blast-off time!',     won: 'You finished every mission. You are a real Vacuum Hero!' },
];
// Robot vacuums, one for each of the first two missions. They clean the floor and leave the messes to you.
const BOTS = [
  { name: 'Bip', color: '#3fdcae', dark: '#1d9c79' },
  { name: 'Bop', color: '#ff9a3c', dark: '#cc6a12' },
];

const FOES = {
  brick: { r: 20, h: 22, toy: 1, pts: 50,  back: 0 },
  robot: { r: 24, h: 52, toy: 1, pts: 100, back: 16, speed: 75 },
  car:   { r: 25, h: 32, toy: 1, pts: 120, back: 16, speed: 400 },
  dog:   { r: 27, h: 46, pts: 150, back: 18, speed: 185, bye: ['Woof?!', 'Nap time!'] },
  cat:   { r: 23, h: 40, pts: 150, back: 18, speed: 60,  bye: ['Mrrow!', 'Hmph!'] },
  mom:   { r: 26, h: 86, pts: 300, back: 26, speed: 165, bye: ['Okay, okay! Carry on!'], hp: 2 },
};

const MOM_LINES = ['Homework time!', 'Did you brush your teeth?', 'Put a sweater on!', 'Give me a hug first!', 'Have you had a vegetable today?'];
