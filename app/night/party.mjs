import { check, random, shuffle, finish } from './core.mjs'
const pick = (list) => list[random(list.length)]
const questions = [
  ['Who directed RRR?', 'S. S. Rajamouli', 'Sukumar', 'Mani Ratnam'],
  ['Which film features Rancho?', '3 Idiots', 'PK', 'Dangal'],
  ['Who plays Pushpa Raj?', 'Allu Arjun', 'Prabhas', 'Ram Charan'],
  ['Which film features Geet and Aditya?', 'Jab We Met', 'Barfi', 'Queen'],
  [
    'Who composed the music for Roja?',
    'A. R. Rahman',
    'Anirudh',
    'Devi Sri Prasad',
  ],
  ['Which movie features Chitti the robot?', 'Enthiran', 'Eega', 'Krrish'],
  [
    'Which city is central to the story of Charminar in Okkadu?',
    'Hyderabad',
    'Mumbai',
    'Chennai',
  ],
  ['Which sport does Jersey follow?', 'Cricket', 'Hockey', 'Kabaddi'],
  [
    'Who played Gabbar Singh in Sholay?',
    'Amjad Khan',
    'Dharmendra',
    'Sanjeev Kumar',
  ],
  ['Which film features the song Naatu Naatu?', 'RRR', 'Baahubali', 'Pushpa'],
  ['In Eega, what does Nani return as?', 'Fly', 'Bee', 'Eagle'],
  ['Which movie follows a blind pianist?', 'Andhadhun', 'Raazi', 'Don'],
]
const clean = (x) =>
  String(x)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
const reset = (r) => {
  r.picks = r.names.map(() => null)
  r.phaseNo = (r.phaseNo || 0) + 1
}
const indices = (r) => r.names.map((_, i) => i)
function tally(r, filter = () => true) {
  const counts = r.names.map(
    (_, i) => r.picks.filter((x, j) => filter(j) && x === i).length,
  )
  return indices(r).filter(
    (i) => counts[i] && counts[i] === Math.max(...counts),
  )
}
export function partyStart(r) {
  reset(r)
  switch (r.kind) {
    case 'mafia':
      r.roles = shuffle(
        r.names.map((_, i) =>
          i === 0
            ? 'Doctor'
            : i === 1
              ? 'Detective'
              : i < (r.names.length >= 7 ? 4 : 3)
                ? 'Mafia'
                : 'Villager',
        ),
      )
      r.dead = []
      r.reports = {}
      r.phase = 'Night'
      r.turn = -1
      break
    case 'vote':
      r.question =
        'Who is most likely to ' +
        pick([
          'say “five minutes” while still in bed?',
          'start a startup after one chai?',
          'bring biryani to a potluck and eat half?',
          'book Goa tickets before asking the group?',
          'sleep through their own alarm on a video call?',
        ])
      r.turn = -1
      break
    case 'quiz': {
      const [q, ...options] = pick(questions.filter((a) => a[0] !== r.previous))
      r.question = q
      r.secret = options[0]
      r.options = shuffle(options)
      r.turn = -1
      break
    }
    case 'act':
      r.secret = pick([
        'Sholay',
        'Eega',
        'Pushpa',
        'Baahubali',
        'Dangal',
        'Animal',
        'Jersey',
        '3 Idiots',
        'Queen',
        'Don',
        'Happy Days',
        'Dil Chahta Hai',
      ])
      break
    case 'draw':
      r.strokes = []
      r.secret = pick(
        'chai,biryani,auto rickshaw,peacock,mango,pressure cooker,cricket bat,umbrella,coconut,traffic jam,samosa,train,waterfall,headphones'.split(
          ',',
        ),
      )
      break
  }
  delete r.previous
}
function mafia(r, i, a) {
  const night = r.phase === 'Night',
    m = (j) => r.roles[j] === 'Mafia',
    alive = indices(r).filter((j) => !r.dead.includes(j))
  check(
    alive.includes(i) &&
      alive.includes(a.value) &&
      (!night
        ? i !== a.value
        : r.roles[i] !== 'Villager' && (!m(i) || !m(a.value))),
  )
  r.picks[i] = a.value
  if (
    alive.some(
      (j) => (!night || r.roles[j] !== 'Villager') && r.picks[j] === null,
    )
  )
    return
  let losers = tally(r, (j) => !night || m(j))
  if (night) {
    const d = r.picks[r.roles.indexOf('Detective')]
    if (Number.isInteger(d))
      r.reports[r.roles.indexOf('Detective')] =
        r.names[d] + (m(d) ? ' is Mafia' : ' is innocent')
    if (losers.includes(r.picks[r.roles.indexOf('Doctor')])) losers = []
  }
  if (losers.length === 1) r.dead.push(losers[0])
  const msg =
    losers.length === 1 ? r.names[losers[0]] + ' is out.' : 'Nobody eliminated.'
  const left = alive.filter((j) => !r.dead.includes(j)),
    count = left.filter(m).length
  if (!count || count * 2 >= left.length)
    return finish(
      r,
      indices(r).filter((j) => m(j) === !!count),
      msg + (count ? ' Mafia win!' : ' Village wins!'),
    )
  r.message = msg
  r.phase = night ? 'Day' : 'Night'
  reset(r)
}
export function party(r, i, a) {
  const v = a.value,
    owner = i === r.turn
  if (r.kind === 'draw' && owner) {
    if (a.op === 'pass') return finish(r, [], 'Passed · ' + r.secret)
    if (a.op === 'clear') {
      r.strokes = []
      r.inks = []
      r.boardEpoch = (r.boardEpoch || 0) + 1
      return
    }
    if (a.op === 'undo') {
      r.strokes.pop()
      r.inks?.pop()
      r.boardEpoch = (r.boardEpoch || 0) + 1
      return
    }
    check(
      a.epoch === undefined || a.epoch === (r.boardEpoch || 0),
      'Drawing changed. Try again.',
    )
    const colors = [
      '#183d38',
      '#ec644b',
      '#e4ae35',
      '#299a83',
      '#447acc',
      '#9e65b9',
      '#fffbec',
    ]
    check(a.color === undefined || colors.includes(a.color))
    check(a.width === undefined || [3, 6, 11].includes(a.width))
    check(
      a.op === 'stroke' &&
        r.strokes.length < 160 &&
        Array.isArray(v) &&
        v.length >= 4 &&
        v.length <= 600 &&
        v.length % 2 === 0 &&
        v.every(
          (x, i) => Number.isInteger(x) && x >= 0 && x <= (i % 2 ? 300 : 600),
        ),
    )
    r.inks ??= r.strokes.map(() => ({ color: colors[0], width: 3 }))
    r.strokes.push(v)
    r.inks.push({ color: a.color || colors[0], width: a.width || 3 })
    return
  }
  if (['draw', 'act'].includes(r.kind)) {
    if (owner && a.op === 'pass') return finish(r, [], 'Passed · ' + r.secret)
    check(
      !owner &&
        a.op === 'guess' &&
        typeof v === 'string' &&
        v.trim() &&
        v.length <= 60,
    )
    if (clean(v) === clean(r.secret))
      return finish(r, [i, r.turn], 'Correct! ' + r.secret)
    r.message = r.names[i] + ' guessed ' + v
    return
  }
  if (r.kind === 'dare') {
    check(owner)
    if (a.op === 'pass') return finish(r, [], 'Passed')
    if (a.op === 'done' && r.question)
      return finish(r, [i], 'Challenge complete!')
    check(!r.question && ['truth', 'dare'].includes(a.op))
    r.question =
      r.challenge?.[a.op] ||
      pick(
        a.op === 'truth'
          ? [
              'Which group plan did you secretly hope would get cancelled?',
              'What was your most embarrassing autocorrect?',
              'Which movie always makes you cry?',
              'What is your strangest food combination?',
            ]
          : [
              'Sell us a spoon like a luxury car.',
              'Do cricket commentary on someone making chai.',
              'Sing a movie song like a newsreader.',
              'Give your chair an award speech.',
            ],
      )
    return
  }
  if (r.kind === 'lie' && !r.options) {
    check(
      owner &&
        a.op === 'write' &&
        Array.isArray(v) &&
        v.length === 3 &&
        v.every((x) => typeof x === 'string' && x.trim() && x.length <= 110) &&
        new Set(v).size === 3 &&
        [0, 1, 2].includes(a.lie),
    )
    r.options = v
    r.secret = v[a.lie]
    r.picks[i] = -1
    return
  }
  check(
    a.op === 'pick' &&
      r.phaseNo === a.phaseNo &&
      r.picks[i] === null &&
      Number.isInteger(v),
  )
  if (r.kind === 'mafia') return mafia(r, i, a)
  check((r.options || r.names)[v])
  r.picks[i] = v
  if (r.picks.includes(null)) return
  if (r.kind === 'vote') return finish(r, tally(r), 'The votes are in!')
  const wins = indices(r).filter((j) => r.options[r.picks[j]] === r.secret)
  finish(
    r,
    !wins.length && r.kind === 'lie' ? [r.turn] : wins,
    'Answer · ' + r.secret,
  )
}
