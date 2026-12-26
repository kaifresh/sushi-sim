// ---------------------------------------------------------------------------
// THE PRIORS. Everything about who these people are lives here. Change numbers
// in this file to change the story.
// ---------------------------------------------------------------------------
export const SHOP_NAME = 'Half Moon Sushi';
export const DAY = 720;            // seconds in a day (12 minutes)
export const OPEN = 95;            // beginning -> middle
export const LAST_ORDERS = 600;    // middle -> end
export const GATHER = 662;         // family sits down
export const STORY_DAYS = 20;

export const ECONOMY = { start: 2400, fixedPerDay: 500, foodCost: 0.3 };

/* Traits run 0..1.
   attention   how quickly they notice that something needs doing
   forget      how often a noticed job slips their mind
   comms       how clearly they tell others "I've got it"
   patience    how well they absorb bad news
   temper      how likely tension becomes an argument
   empathy     how likely they help or comfort
   slack       how often they wander off task
   affinity    how much each kind of job feels like THEIR job              */
export const STAFF = {
  mum: {
    name: 'Mum', goal: 'Keep the shop open and the boys fed',
    speed: 1.5, attention: 0.75, forget: 0.35, comms: 0.45, patience: 0.6, temper: 0.5, empathy: 0.75, slack: 0.03,
    skill: { sushi: 0.5, hot: 0.55, service: 0.5, clean: 0.75 },
    affinity: { sushi: 1.25, hot: 0.55, rice: 1.1, wash: 0.45, serve: 0.3, pack: 0.4, order: 0.18, counter: 0.22, uber: 0.1, seat: 0.12, bill: 0.15, clear: 0.2, mop: 0.35, phone: 0.35, fix: 0.3, prep: 1, shoo: 0.6, restock: 0.5, fetch: 1.2 },
    home: [-0.95, -1.43],
  },
  dan: {
    name: 'Dan', goal: 'Every customer leaves happy',
    speed: 1.75, attention: 0.8, forget: 0.4, comms: 0.55, patience: 0.65, temper: 0.4, empathy: 0.6, slack: 0.05,
    skill: { sushi: 0.2, hot: 0.25, service: 0.66, clean: 0.6 },
    affinity: { seat: 1.15, order: 1.3, counter: 1.25, uber: 0.9, serve: 1.2, pack: 1, bill: 1.1, clear: 0.8, wash: 0.35, mop: 0.7, phone: 0.9, fix: 0.6, rice: 0.15, sushi: 0.07, hot: 0.06, prep: 1, shoo: 0.9, restock: 1.2, fetch: 0.3 },
    home: [-2.3, -1.43],
  },
  toby: {
    name: 'Toby', goal: 'Prove he is a real cook',
    speed: 1.65, attention: 0.5, forget: 0.6, comms: 0.3, patience: 0.45, temper: 0.55, empathy: 0.55, slack: 0.12,
    skill: { sushi: 0.28, hot: 0.48, service: 0.35, clean: 0.4 },
    affinity: { hot: 1.35, sushi: 0.35, rice: 0.4, wash: 0.7, serve: 0.25, pack: 0.3, clear: 0.2, mop: 0.2, fix: 0.5, order: 0.08, counter: 0.1, uber: 0.12, seat: 0.05, bill: 0.07, phone: 0.12, prep: 0.7, shoo: 0.5, restock: 0.6, fetch: 0.7 },
    home: [1.15, -1.43],
  },
  gary: {
    name: 'Gary', goal: 'Be admired as a great chef',
    speed: 1.3, attention: 0.45, forget: 0.3, comms: 0.15, patience: 0.25, temper: 0.85, empathy: 0.12, slack: 0.3,
    skill: { sushi: 0.85, hot: 0.7, service: 0.2, clean: 0.2 },
    affinity: { sushi: 1.3, hot: 0.6, rice: 0.15, prep: 0.3, fetch: 0.4 },
    home: [-0.27, -1.43],
  },
};

// Starting relationships, -1 (feud) .. 1 (close).
export const RELATIONS = {
  'dan|mum': 0.45, 'mum|toby': 0.5, 'dan|toby': 0.2,
  'gary|mum': 0.1, 'dan|gary': -0.25, 'gary|toby': -0.05,
};

// How someone wakes up. `lean` is how good (+) or rough (-) it is; yesterday's
// mood decides which way the draw tilts.
export const TEMPERAMENTS = [
  { id: 'rested', icon: '😌', label: 'slept well', lean: 1, mood: 0.25, energy: 0.15 },
  { id: 'fired', icon: '🔥', label: 'is fired up', lean: 1, mood: 0.35, speed: 1.12, forget: 0.1 },
  { id: 'inlove', icon: '😍', label: 'got a nice text', lean: 1, mood: 0.4, forget: 0.15 },
  { id: 'singing', icon: '🎵', label: 'has a song stuck in their head', lean: 1, mood: 0.3, attention: -0.1 },
  { id: 'focused', icon: '🎯', label: 'is weirdly focused', lean: 1, mood: 0.1, attention: 0.2, forget: -0.25 },
  { id: 'kind', icon: '🫶', label: 'is feeling generous', lean: 1, mood: 0.2, empathy: 0.25, temper: -0.2 },
  { id: 'coffee', icon: '☕', label: 'had three coffees', lean: 0, mood: 0.1, speed: 1.22, forget: 0.2, temper: 0.15 },
  { id: 'youtube', icon: '📺', label: 'watched one cooking video', lean: 0, mood: 0.3, skill: -0.05, speed: 1.08 },
  { id: 'dreamy', icon: '💭', label: 'is away with the fairies', lean: 0, mood: 0.1, attention: -0.25, forget: 0.2 },
  { id: 'quiet', icon: '😶', label: 'is not talking yet', lean: 0, comms: -0.25 },
  { id: 'tired', icon: '🥱', label: 'barely slept', lean: -1, mood: -0.15, energy: -0.25, speed: 0.9 },
  { id: 'worried', icon: '💸', label: 'did the sums at 3am', lean: -1, mood: -0.25, attention: 0.1, forget: 0.1 },
  { id: 'cranky', icon: '😤', label: 'woke up cranky', lean: -1, mood: -0.3, temper: 0.25, patience: -0.15 },
  { id: 'sore', icon: '🤕', label: 'slept on a bad pillow', lean: -1, mood: -0.15, speed: 0.85 },
  { id: 'heartbroken', icon: '💔', label: 'left on read', lean: -1, mood: -0.35, forget: 0.15, attention: -0.1 },
  { id: 'hungry', icon: '😋', label: 'skipped breakfast', lean: -1, mood: -0.1, energy: -0.15, slack: 0.1 },
];

export const MENU = [
  { id: 'salmon', name: 'Salmon roll', station: 'sushi', price: 15, icon: '🍣' },
  { id: 'cali', name: 'California roll', station: 'sushi', price: 14, icon: '🍣' },
  { id: 'dragon', name: 'Dragon roll', station: 'sushi', price: 19, icon: '🐉' },
  { id: 'poke', name: 'Poke bowl', station: 'sushi', price: 18, icon: '🥗' },
  { id: 'katsu', name: 'Chicken katsu', station: 'hot', price: 18, icon: '🍛' },
  { id: 'gyoza', name: 'Gyoza', station: 'hot', price: 11, icon: '🥟' },
  { id: 'udon', name: 'Udon', station: 'hot', price: 17, icon: '🍜' },
  { id: 'tempura', name: 'Tempura', station: 'hot', price: 16, icon: '🍤' },
];

export const CUSTOMER_TYPES = [
  { id: 'regular', weight: 5, patience: 0.6, fussy: 0.4, tip: 0.3 },
  { id: 'tradie', weight: 2, patience: 0.45, fussy: 0.15, tip: 0.4, hungry: 1 },
  { id: 'student', weight: 2, patience: 0.7, fussy: 0.2, tip: 0.05 },
  { id: 'nonna', weight: 1.5, patience: 0.8, fussy: 0.7, tip: 0.3 },
  { id: 'suit', weight: 1.8, patience: 0.25, fussy: 0.6, tip: 0.35 },
  { id: 'gym', weight: 1.2, patience: 0.5, fussy: 0.5, tip: 0.2, hungry: 1 },
  { id: 'foodie', weight: 1.2, patience: 0.5, fussy: 0.9, tip: 0.5 },
];

export const CHAPTERS = [
  [1, 'Gary\'s Kitchen'], [4, 'Short-handed'], [8, 'Finding a Rhythm'],
  [13, 'The Squeeze'], [18, 'One Last Push'],
];
export const chapterFor = (day) => CHAPTERS.filter(([d]) => d <= day).pop()[1];
