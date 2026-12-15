import { random, shuffle } from './night/core.mjs'
const movies = {
  Sholay: '🏍️ 👬 🏜️ 🔥',
  Eega: '🪰 ❤️ 😤',
  Pushpa: '🪓 🌲 🚛 💰',
  Baahubali: '💪 🏔️ 👶 👑',
  Dangal: '👨‍👧‍👧 🤼 🥇',
  Animal: '👨‍👦 🩸 🐾',
  Jersey: '🏏 👕 👨‍👦',
  '3 Idiots': '3️⃣ 🎓 🤪',
  Queen: '👰 ✈️ 🇫🇷 👑',
  Don: '🕶️ 👔 👥 🚓',
  'Happy Days': '🎓 👫 ☀️ 😊',
  'Dil Chahta Hai': '❤️ 👬 🚗 🏖️',
}
const sketches = {
  chai: [
    [205, 110, 215, 218, 242, 238, 350, 238, 382, 215, 390, 110, 205, 110],
    [390, 130, 427, 125, 443, 145, 428, 185, 385, 195],
    [175, 245, 425, 245],
    [260, 94, 248, 70, 265, 42],
    [311, 94, 298, 64, 312, 26],
    [355, 94, 348, 76, 360, 55],
  ],
  umbrella: [
    [
      120, 142, 150, 90, 210, 47, 300, 28, 390, 47, 450, 90, 480, 142, 435, 125,
      390, 142, 345, 125, 300, 142, 255, 125, 210, 142, 165, 125, 120, 142,
    ],
    [300, 12, 300, 28, 247, 56, 210, 142],
    [300, 28, 354, 56, 390, 142],
    [300, 142, 300, 245, 283, 262, 260, 259, 250, 236],
  ],
  'cricket bat': [
    [185, 227, 317, 95, 350, 85, 370, 105, 359, 139, 227, 271, 185, 227],
    [350, 85, 421, 14, 441, 34, 370, 105],
    [319, 99, 339, 121, 345, 153],
    [
      400, 200, 415, 185, 438, 185, 453, 200, 453, 225, 438, 240, 415, 240, 400,
      225, 400, 200,
    ],
    [407, 194, 431, 207, 445, 233],
  ],
  headphones: [
    [
      167, 168, 167, 114, 190, 70, 246, 35, 350, 35, 405, 70, 430, 114, 430,
      168,
    ],
    [167, 168, 200, 140, 230, 140, 230, 259, 200, 259, 167, 231, 167, 168],
    [430, 168, 400, 140, 370, 140, 370, 259, 400, 259, 430, 231, 430, 168],
    [200, 140, 200, 259],
    [400, 140, 400, 259],
  ],
  train: [
    [110, 207, 110, 95, 255, 95, 255, 144, 378, 144, 403, 207, 110, 207],
    [100, 95, 100, 75, 265, 75, 265, 95],
    [135, 115, 225, 115, 225, 161, 135, 161, 135, 115],
    [320, 144, 320, 100, 365, 100, 365, 144],
    [340, 88, 320, 62, 360, 38, 410, 47, 445, 28],
    [142, 207, 153, 239, 187, 239, 198, 207],
    [304, 207, 315, 239, 349, 239, 360, 207],
    [60, 245, 520, 245],
  ],
}
export function clues(r) {
  if (!['act', 'draw'].includes(r.kind)) return
  r.turn = 1
  r.practiceClue = true
  if (r.kind === 'act') {
    r.rebus = movies[r.secret]
    r.message = 'Guess the movie from the emojis'
  } else {
    r.secret = shuffle(Object.keys(sketches))[0]
    r.strokes = [sketches[r.secret][0]]
    r.message = 'Guess the sketch'
  }
}
export function partyMove(r, i) {
  if (r.kind === 'draw') {
    const value = sketches[r.secret]?.[r.strokes.length]
    if (value) return { op: 'stroke', value }
    return
  }
  if (r.kind === 'act') return
  if (r.kind === 'dare') {
    if (r.turn !== i) return
    if (!r.question) return { op: 'truth' }
    const answers = [
      'The 5 AM sunrise trek. I was still charging.',
      'I texted “love you” to the delivery driver.',
      'WALL-E. Every single time.',
      'Biscuits dipped in rasam.',
    ]
    return {
      op: 'done',
      answer:
        answers[
          ['group plan', 'autocorrect', 'movie', 'food'].findIndex((k) =>
            r.question.includes(k),
          )
        ],
    }
  }
  if (r.kind === 'lie' && !r.options) {
    if (r.turn !== i) return
    const facts = shuffle([
      [
        'I can castle in chess',
        'I have a pet dragon',
        'I know how to deal cards',
      ],
      ['I play cricket', 'I can taste your chai', 'I can bowl a strike'],
      ['I play pool', 'I can see hidden cards', 'I can draw a train'],
    ])[0]
    const value = shuffle([...facts])
    return { op: 'write', value, lie: value.indexOf(facts[1]) }
  }
  if (r.picks[i] !== null) return
  if (r.kind === 'mafia') {
    const night = r.phase === 'Night',
      role = r.roles[i]
    if (r.dead.includes(i) || (night && role === 'Villager')) return
    const candidates = r.names
      .map((_, j) => j)
      .filter(
        (j) =>
          j !== i &&
          !r.dead.includes(j) &&
          !(night && role === 'Mafia' && r.roles[j] === 'Mafia'),
      )
    const suspect = candidates.find(
      (j) => r.reports[i] === r.names[j] + ' is Mafia',
    )
    return {
      op: 'pick',
      value: suspect ?? candidates[random(candidates.length)],
    }
  }
  return { op: 'pick', value: random((r.options || r.names).length) }
}
