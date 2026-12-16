import { shuffle } from './core.mjs'
import { sketches } from '../practice-party.mjs'
export const contentModes = [
  'draw',
  'act',
  'quiz',
  'lie',
  'dare',
  'vote',
  'mafia',
]
export const canonical = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/s$/, '')
const words =
  'bicycle,butterfly,pizza,giraffe,rocket,ice cream,elephant,castle,sunflower,helicopter,octopus,ladder,backpack,lighthouse,turtle,snowman,volcano,camera,rainbow,watermelon,teapot,kite,scissors,glasses,toothbrush,pineapple,crown,boat,candle,guitar,football,clock,key,fish,carrot,house,apple,banana,tree,mushroom,star,moon,sun,cloud,car,bus,flower,balloon,bell,book,tent,envelope,diamond,bridge,chair,table,door,window,robot,cat,dog,rabbit,owl,penguin,whale,dolphin,shark,crab,frog,snake,spider,bee,ant,horse,zebra,lion,tiger,cow,pig,duck,chicken,parrot,airplane,skateboard,scooter,tractor,submarine,spaceship,traffic light,stop sign,train tracks,well,bucket,watering can,hammer,saw,paintbrush,pencil,ruler,eraser,bowl,plate,fork,spoon,bottle,cup,fridge,oven,fan,television,computer,phone,keyboard,mouse,shoe,sock,hat,shirt,trousers,watch,ring,necklace,comb,mirror,bed,pillow,blanket,sofa,stairs,fence,gate,waterfall,river,mountain,island,beach,desert,forest,leaf,acorn,coconut,mango,grapes,strawberry,cherry,orange,lemon,pear,samosa,dosa,idli,jalebi,chai,biryani,auto rickshaw,peacock,pressure cooker,cricket bat,umbrella,headphones'.split(
    ',',
  )
const circle = (x, y, rx, ry = rx) =>
  Array.from({ length: 25 }, (_, i) => [
    Math.round(x + rx * Math.cos((i * Math.PI) / 12)),
    Math.round(y + ry * Math.sin((i * Math.PI) / 12)),
  ]).flat()
const rect = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h, x, y]
export const extraSketches = {
  house: [
    [160, 130, 300, 30, 440, 130],
    rect(180, 130, 240, 145),
    rect(270, 185, 60, 90),
    rect(205, 157, 40, 40),
    rect(355, 157, 40, 40),
  ],
  sun: [
    circle(300, 150, 65),
    ...Array.from({ length: 12 }, (_, i) => [
      300 + Math.round(82 * Math.cos((i * Math.PI) / 6)),
      150 + Math.round(82 * Math.sin((i * Math.PI) / 6)),
      300 + Math.round(115 * Math.cos((i * Math.PI) / 6)),
      150 + Math.round(115 * Math.sin((i * Math.PI) / 6)),
    ]),
  ],
  moon: [
    [
      345, 35, 275, 42, 225, 80, 206, 142, 224, 207, 277, 250, 345, 257, 294,
      218, 268, 151, 291, 83, 345, 35,
    ],
  ],
  fish: [
    [
      140, 150, 220, 78, 340, 80, 430, 150, 340, 225, 220, 222, 140, 150, 80,
      85, 80, 215, 140, 150,
    ],
    circle(350, 131, 8),
    [315, 94, 300, 142, 315, 210],
  ],
  car: [
    rect(130, 135, 340, 85),
    [180, 135, 225, 65, 355, 65, 405, 135],
    [285, 65, 285, 135],
    circle(215, 220, 32),
    circle(395, 220, 32),
  ],
  balloon: [
    circle(300, 110, 65, 85),
    [300, 196, 285, 212, 313, 212, 300, 196],
    [300, 212, 315, 235, 290, 260, 300, 285],
  ],
  clock: [
    circle(300, 150, 112),
    [300, 150, 300, 65],
    [300, 150, 365, 176],
    [300, 43, 300, 57],
    [300, 245, 300, 258],
    [190, 150, 205, 150],
    [395, 150, 409, 150],
  ],
  tree: [
    [
      275, 270, 275, 175, 205, 175, 175, 140, 190, 105, 213, 90, 207, 55, 245,
      30, 279, 44, 300, 22, 345, 41, 354, 79, 392, 90, 406, 140, 370, 175, 325,
      175, 325, 270,
    ],
    [240, 270, 360, 270],
  ],
  boat: [
    [130, 200, 470, 200, 421, 260, 188, 260, 130, 200],
    [300, 200, 300, 20, 420, 177, 300, 177],
    [280, 55, 185, 177, 280, 177, 280, 55],
    [100, 280, 200, 273, 300, 282, 400, 273, 490, 280],
  ],
  envelope: [
    rect(150, 65, 300, 170),
    [150, 65, 300, 170, 450, 65],
    [150, 235, 254, 145],
    [450, 235, 345, 145],
  ],
  kite: [
    [300, 20, 385, 100, 300, 220, 215, 100, 300, 20, 300, 220],
    [215, 100, 385, 100],
    [300, 220, 325, 245, 295, 268, 320, 289],
    [320, 245, 340, 235, 340, 255, 320, 245],
  ],
  candle: [
    rect(260, 110, 80, 155),
    [260, 110, 275, 130, 290, 115, 310, 134, 325, 110],
    [300, 110, 300, 85],
    [300, 85, 276, 65, 300, 20, 324, 65, 300, 85],
    [220, 265, 380, 265],
  ],
  book: [
    rect(160, 50, 280, 205),
    [300, 50, 300, 255],
    [180, 80, 275, 80],
    [180, 110, 275, 110],
    [325, 80, 420, 80],
    [325, 110, 420, 110],
    [160, 50, 145, 65, 145, 270, 425, 270, 440, 255],
  ],
  ladder: [
    [240, 25, 240, 275],
    [360, 25, 360, 275],
    ...Array.from({ length: 6 }, (_, i) => [
      240,
      50 + i * 40,
      360,
      50 + i * 40,
    ]),
  ],
  glasses: [
    circle(225, 145, 65, 48),
    circle(385, 145, 65, 48),
    [290, 135, 305, 125, 320, 135],
    [160, 130, 120, 80],
    [450, 130, 490, 80],
  ],
  icecream: [
    [245, 150, 355, 150, 300, 280, 245, 150],
    [
      245, 150, 219, 124, 223, 82, 247, 55, 285, 45, 321, 45, 355, 65, 378, 103,
      365, 140, 355, 150,
    ],
    [260, 175, 329, 210],
    [278, 210, 342, 175],
  ],
  tent: [
    [300, 25, 130, 260, 470, 260, 300, 25],
    [300, 25, 300, 260],
    [300, 100, 230, 260],
    [300, 100, 370, 260],
  ],
  robot: [
    rect(220, 40, 160, 110),
    circle(260, 85, 13),
    circle(340, 85, 13),
    [260, 125, 340, 125],
    rect(230, 155, 140, 95),
    [300, 40, 300, 15],
    [230, 170, 190, 205, 170, 160],
    [370, 170, 410, 205, 430, 160],
    [255, 250, 255, 280, 220, 280],
    [345, 250, 345, 280, 380, 280],
  ],
  mushroom: [
    [170, 145, 200, 75, 250, 30, 350, 30, 400, 75, 430, 145, 170, 145],
    [270, 145, 250, 265, 350, 265, 330, 145],
    circle(250, 90, 15),
    circle(340, 70, 18),
    circle(385, 120, 12),
  ],
  flower: [
    circle(300, 100, 28),
    ...Array.from({ length: 6 }, (_, i) =>
      circle(
        300 + Math.round(48 * Math.cos((i * Math.PI) / 3)),
        100 + Math.round(48 * Math.sin((i * Math.PI) / 3)),
        27,
      ),
    ),
    [300, 150, 300, 280],
    [300, 230, 250, 180, 220, 180, 240, 215, 300, 230],
  ],
  key: [
    circle(230, 95, 55),
    circle(230, 95, 22),
    [255, 145, 350, 255, 380, 230, 361, 211, 348, 225, 330, 205, 345, 192],
  ],
  pizza: [
    [170, 55, 430, 55, 300, 270, 170, 55],
    [183, 77, 417, 77],
    circle(250, 110, 14),
    circle(347, 111, 14),
    circle(300, 174, 14),
  ],
  camera: [
    rect(140, 90, 320, 155),
    circle(300, 167, 57),
    circle(300, 167, 37),
    [215, 90, 235, 55, 365, 55, 385, 90],
    rect(395, 110, 40, 22),
  ],
  snowman: [
    circle(300, 75, 40),
    circle(300, 153, 52),
    circle(300, 238, 65),
    [250, 30, 350, 30],
    [267, 30, 267, 5, 333, 5, 333, 30],
    [249, 150, 185, 110],
    [350, 150, 415, 110],
    [300, 74, 329, 82, 300, 87],
  ],
  chair: [
    rect(225, 40, 150, 125),
    [225, 165, 195, 200, 355, 200, 375, 165],
    [200, 200, 200, 280],
    [350, 200, 350, 280],
    [225, 165, 225, 260],
    [375, 165, 375, 260],
  ],
  table: [
    [170, 85, 430, 85, 475, 155, 125, 155, 170, 85],
    [145, 155, 145, 270],
    [455, 155, 455, 270],
    [190, 85, 190, 155],
    [410, 85, 410, 155],
  ],
  crown: [
    [
      160, 230, 145, 70, 230, 130, 300, 30, 370, 130, 455, 70, 440, 230, 160,
      230,
    ],
    [160, 200, 440, 200],
    circle(230, 175, 12),
    circle(300, 170, 12),
    circle(370, 175, 12),
  ],
}
const allSketches = { ...sketches, ...extraSketches }
export const fallbackDrawCount = Object.keys(allSketches).length
const truths = [
  'What silly purchase do you still defend?',
  'What food could you eat every day?',
  'What is your most useless talent?',
  'What was your funniest misunderstanding?',
  'Which song do you know every word to?',
  'What would your autobiography be called?',
  'What is your weirdest childhood belief?',
  'Which movie character are you most like?',
  'What tiny thing instantly cheers you up?',
  'What is your worst cooking experiment?',
  'Which fictional place would you visit?',
  'What did you last forget at home?',
  'What is your most dramatic overreaction?',
  'What is your strangest nickname?',
  'What habit would your friends recognise instantly?',
  'Which chore do you keep postponing?',
  'Which snack do you refuse to share?',
  'What was your first game obsession?',
  'What would you do with an extra hour today?',
  'What would you name a pet dinosaur?',
]
const dares = [
  'Narrate making chai like a cricket final.',
  'Give a spoon a dramatic product launch.',
  'Introduce yourself as a confused time traveller.',
  'Give a weather report about your mood.',
  'Advertise invisible shoes.',
  'Thank a chair in an award speech.',
  'Speak like a robot for thirty seconds.',
  'Explain pizza to an alien.',
  'Make up a superhero with a useless power.',
  'Describe your day using only movie titles.',
  'Invent a dance move while seated.',
  'Give your water bottle a motivational speech.',
  'Pretend to be a GPS that is completely lost.',
  'Review a biscuit like a food critic.',
  'Do a dramatic reading of a grocery list.',
  'Invent a new festival and explain it.',
  'Act like a sleepy news anchor.',
  'Make up a slogan for this group.',
  'Perform a silent celebration.',
  'Explain a phone to someone from the year 1500.',
]
const films =
  'Sholay,Eega,Pushpa,Baahubali,Dangal,Animal,Jersey,3 Idiots,Queen,Don,Happy Days,Dil Chahta Hai,Lagaan,PK,RRR,Titanic,Avatar,The Lion King,Finding Nemo,Frozen,Up,Cars,Ratatouille,Kung Fu Panda,Toy Story,Jaws,Spider Man,Batman,Superman,The Jungle Book'.split(
    ',',
  )
const emoji = [
  '🏍️👬🏜️🔥',
  '🪰❤️😤',
  '🪓🌲🚛💰',
  '💪🏔️👶👑',
  '👨‍👧‍👧🤼🥇',
  '👨‍👦🩸🐾',
  '🏏👕👨‍👦',
  '3️⃣🎓🤪',
  '👰✈️🇫🇷👑',
  '🕶️👔👥🚓',
  '🎓👫☀️😊',
  '❤️👬🚗🏖️',
  '🏏🌾💰',
  '👽📻🌍',
  '👬🔥🌊',
  '🚢🧊💔',
  '🔵👽🌳',
  '🦁👑🌅',
  '🐠🔎🌊',
  '❄️👸⛄',
  '🏠🎈👴',
  '🏎️🏁',
  '🐀👨‍🍳🍲',
  '🐼🥋',
  '🤠🚀🧸',
  '🦈🏖️',
  '🕷️🧑🏙️',
  '🦇🌃🦸',
  '🦸🔴✈️',
  '👦🐻🐯🌴',
]
const questions = [
  ['Who directed RRR?', 'S. S. Rajamouli', 'Sukumar', 'Mani Ratnam'],
  ['Which film features Rancho?', '3 Idiots', 'PK', 'Dangal'],
  [
    'Who composed the music for Roja?',
    'A. R. Rahman',
    'Anirudh',
    'Devi Sri Prasad',
  ],
  ['Which sport does Jersey follow?', 'Cricket', 'Hockey', 'Kabaddi'],
  ['Which film features Chitti the robot?', 'Enthiran', 'Eega', 'Krrish'],
  [
    'Who played Gabbar Singh in Sholay?',
    'Amjad Khan',
    'Dharmendra',
    'Sanjeev Kumar',
  ],
  ['Which film is about a rat who cooks?', 'Ratatouille', 'Cars', 'Up'],
  ['Which film features the song Naatu Naatu?', 'RRR', 'Pushpa', 'Baahubali'],
  [
    'Who directed Jurassic Park?',
    'Steven Spielberg',
    'James Cameron',
    'Christopher Nolan',
  ],
  ['What is the name of the cowboy in Toy Story?', 'Woody', 'Buzz', 'Rex'],
  ['Which film features Simba?', 'The Lion King', 'Madagascar', 'Finding Nemo'],
  ['Which film features Elsa?', 'Frozen', 'Tangled', 'Moana'],
  ['Who directed Titanic?', 'James Cameron', 'Peter Jackson', 'Ridley Scott'],
  ['In Eega, what does Nani return as?', 'Fly', 'Bee', 'Eagle'],
  ['Which film features Geet and Aditya?', 'Jab We Met', 'Barfi', 'Queen'],
  ['Which superhero is Bruce Wayne?', 'Batman', 'Superman', 'Spider-Man'],
  ['Who plays Jack Sparrow?', 'Johnny Depp', 'Orlando Bloom', 'Tom Cruise'],
  [
    'Which film features a panda named Po?',
    'Kung Fu Panda',
    'Ice Age',
    'Shrek',
  ],
  ['Which film features the character Bhuvan?', 'Lagaan', 'Dangal', 'Swades'],
  ['Which film features a floating house?', 'Up', 'Coco', 'Cars'],
]
const cleanItem = (answer, prompt = '', options = [], strokes = []) => ({
  answer,
  prompt,
  options,
  strokes,
})
function fallback(mode, solo) {
  if (mode === 'draw')
    return solo
      ? Object.entries(allSketches).map(([w, s]) => cleanItem(w, '', [], s))
      : words.map((w) => cleanItem(w))
  if (mode === 'mafia')
    return [
      'a midnight train',
      'a monsoon hill station',
      'a royal wedding',
      'a seaside chai stall',
      'a remote lighthouse',
      'an overnight film shoot',
      'a crowded village fair',
      'a mountain lodge',
      'a houseboat on a quiet lake',
      'an old cinema',
      'a deserted cricket pavilion',
      'a luxury cruise',
      'a family reunion',
      'a rooftop dinner',
      'a rain-soaked bookshop',
      'a railway waiting room',
      'a roadside dhaba',
      'an island resort',
      'a college festival',
      'a hilltop observatory',
    ].map((place) =>
      cleanItem(
        '',
        'Tonight at ' +
          place +
          ', every friendly face has a secret. Who can the group trust?',
      ),
    )
  if (mode === 'act') return films.map((w, i) => cleanItem(w, emoji[i]))
  if (mode === 'quiz')
    return questions.map(([q, a, ...b]) => cleanItem(a, q, [a, ...b]))
  if (mode === 'dare')
    return truths.map((q, i) => cleanItem('truth', q, [dares[i]]))
  if (mode === 'vote')
    return [
      'start a podcast after one chai',
      'adopt a stray cat on holiday',
      'pack snacks for a ten-minute drive',
      'forget where they parked',
      'win a karaoke contest',
      'learn a language for a movie',
      'get lost while following a map',
      'make friends with the waiter',
      'cry at an animated movie',
      'arrive early at the wrong venue',
      'turn leftovers into a feast',
      'organise a surprise party',
      'start dancing at a traffic signal',
      'become a detective over a missing snack',
      'collect mugs from every city',
      'accidentally start a group trend',
      'buy a book and never finish it',
      'make the best road-trip playlist',
      'invent an unnecessary gadget',
      'keep a plant alive the longest',
      'remember everyone’s birthdays',
      'turn a five-minute story into an hour',
      'teach a pet a ridiculous trick',
      'take the most photos of food',
      'become famous for an unusual hobby',
      'win a staring contest',
    ].map((q) => cleanItem('', 'Who is most likely to ' + q + '?'))
  return [
    'food',
    'travel',
    'school',
    'pets',
    'movies',
    'sports',
    'music',
    'childhood',
    'hobbies',
    'technology',
    'holidays',
    'cooking',
    'habits',
    'shopping',
    'dreams',
    'games',
    'books',
    'weather',
    'family',
    'skills',
  ].map((topic) =>
    cleanItem(
      'I can taste a ' + topic + ' memory',
      'Share three stories about ' + topic,
      [
        'I can suggest a game about ' + topic,
        'I can taste a ' + topic + ' memory',
        'I can ask trivia questions about ' + topic,
      ],
    ),
  )
}
export const itemKey = (mode, x) =>
  canonical(
    mode === 'quiz' ||
      mode === 'vote' ||
      mode === 'mafia' ||
      mode === 'dare' ||
      mode === 'lie'
      ? x.prompt
      : x.answer,
  )
export function prepareContent(g) {
  const r = g.round,
    mode = r?.kind
  if (!contentModes.includes(mode)) return
  const queues = (g.contentQueue ??= {}),
    history = (g.contentRecent ??= {})
  const used = (history[mode] ??= [])
  let pool = (queues[mode] || []).filter(
    (x) => !used.includes(itemKey(mode, x)),
  )
  let x = pool.shift()
  if (x) queues[mode] = pool
  else {
    const local = fallback(mode, g.solo)
    const fresh = local.filter((x) => !used.includes(itemKey(mode, x)))
    x = shuffle(
      fresh.length
        ? fresh
        : local
            .filter((x) => itemKey(mode, x) !== used.at(-1))
            .sort(
              (a, b) =>
                used.lastIndexOf(itemKey(mode, a)) -
                used.lastIndexOf(itemKey(mode, b)),
            )
            .slice(0, fresh.length || 1),
    )[0]
  }
  history[mode] = [...used, itemKey(mode, x)].slice(-80)
  r.contentSource = x.ai ? 'AI' : 'Classic'
  if (mode === 'draw') {
    r.secret = x.answer
    r.strokes = []
    r.inks = []
    r.boardEpoch = 0
    if (g.solo) {
      r.turn = 1
      r.practiceClue = true
      r.drawPlan = x.strokes
      r.strokes = [x.strokes[0]]
    }
  } else if (mode === 'act') {
    r.secret = x.answer
    if (g.solo) {
      r.turn = 1
      r.practiceClue = true
      r.rebus = x.prompt
    }
  } else if (mode === 'quiz') {
    r.question = x.prompt
    r.secret = x.answer
    r.options = shuffle([...x.options])
  } else if (mode === 'vote' || mode === 'mafia') r.question = x.prompt
  else if (mode === 'dare') {
    r.challenge = { truth: x.prompt, dare: x.options[0] }
    r.botReply = x.answer
  } else {
    r.writingTheme = x.prompt
    if (g.solo && r.turn === 1) r.botClaims = x
  }
}
