import { liveActive } from '../app/live.mjs'
import { catalog } from '../app/night/catalog.mjs'
// Render only. Keep credentials and the OpenAI call out of the client build.
const instructions = `You are the witty friend at an Indian home poker night. Produce two short English lines with Indian or Telugu comic timing. Praise the winning play in under 65 characters. For the roast, the game prefixes the losing player's name and comma, so address them as "you" in under 105 characters. If no target return an empty roast.
Make the actual move the punchline. Pick a specific detail like a long pause to check (elapsed is in seconds), a huge raise then fold, a cheap showdown, a last-card surprise supported by the facts, a streak or repeat matchup. Combine it with ONE fresh everyday detail (Hyderabad traffic, cinema interval, hostel life, cricket, family plans, a chai stall). Use the style as intensity: Friendly is affectionate, Savage is cheeky, No Mercy is sharp but still playful. Never insult identity, appearance, class or real circumstances. No profanity, personal attacks, stereotypes, gambling advice or invented facts. Never guess hidden hands or claim a bluff. Only mention play chips.
Use {winner} for the primary winner when useful. Never invent names or print internal labels, IDs, brackets other than {winner}, hashtags, emojis or URLs. For multiple winners praise everyone. history is oldest first. Avoid previous jokes, punchlines and analogies. Return only the requested JSON.`
const format = {
  type: 'json_schema',
  name: 'hand_commentary',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['praise', 'roast'],
    properties: { praise: { type: 'string' }, roast: { type: 'string' } },
  },
}

function context(g) {
  if (g.round)
    return {
      game: g.round.kind,
      recentGames: g.matches?.slice(0, 8).map((m) => m.mode),
      style: g.banter,
      players: g.round.names.length,
      winnerCount: g.round.winners.length,
      target: !!g.round.commentary.roast,
      runs: g.round.runs,
      balls: g.round.balls,
      pot: g.round.pot,
      previous: g.previousLines || [],
    }
  const winner = g.award.winners[0]
  const target = g.award.roast?.name
  const summary = (p) =>
    p && {
      invested: p.total,
      folded: p.fold,
      remaining: p.stack,
      streak: p.streak,
      moves: g.movesThisHand
        .filter((x) => x.id === p.id)
        .slice(-8)
        .map(({ id, ...move }) => move),
    }
  const wp = g.ps.find((p) => p.won && p.name === winner.name)
  const tp = g.ps.find((p) => !p.won && !p.left && p.name === target)
  return {
    style: g.banter,
    hand: g.hand,
    board: g.board,
    blind: g.blind,
    payouts: g.award.winners.map((w) => ({
      chips: w.amount,
      hand: w.hand,
      bestFive: w.five,
    })),
    primaryWinner: summary(wp),
    target: summary(tp) ?? null,
    history: g.recentHands.slice(0, -1).map((h) => ({
      hand: h.hand,
      winnerWon: h.won.includes(wp.id),
      ...(tp
        ? {
            targetWon: h.won.includes(tp.id),
            targetFolded: h.folded.includes(tp.id),
            targetLostToWinner: h.lost.includes(tp.id) && h.won.includes(wp.id),
          }
        : {}),
    })),
    previous: g.previousLines || [],
  }
}

function language(g) {
  return g.language === 'Telugu'
    ? 'Write colloquial spoken Telugu using English letters only. Use Telugu grammar and phrasing like friends chatting in Hyderabad, with natural English gaming terms. Never use Telugu script, Hindi or a translated English sentence.'
    : g.language === 'Hinglish'
      ? 'Use conversational Hinglish in Latin letters.'
      : 'Use natural conversational English only.'
}
function clean(line, limit) {
  if (
    typeof line !== 'string' ||
    !line.trim() ||
    line.length > limit ||
    /[\u0c00-\u0c7f<>@\n\r]|https?:|www\.|[{}]/i.test(
      line.replaceAll('{winner}', ''),
    )
  )
    throw Error('Invalid line')
  return line.trim()
}

export function createCommentary(env, request = fetch) {
  const key = env.OPENAI_API_KEY?.trim()
  const limit = Number(env.OPENAI_DAILY_LIMIT ?? 100)
  if (!key || !Number.isSafeInteger(limit) || limit <= 0) return undefined
  let day = -1,
    used = 0,
    minute = []
  comment.usage = () => (day === Math.floor(Date.now() / 86400000) ? used : 0)
  function reserve() {
    const now = Date.now(),
      today = Math.floor(now / 86400000)
    if (today !== day) {
      day = today
      used = 0
    }
    minute = minute.filter((t) => now - t < 60000)
    if (used >= limit || minute.length >= 6) return false
    used++
    minute.push(now)
    return true
  }
  comment.live = async (db, code, g, event) => {
    let line = event.fallback,
      ai = false
    const memory = g.quipMemory.lines
    if (reserve()) {
      try {
        const response = await request('https://api.openai.com/v1/responses', {
          method: 'POST',
          signal: AbortSignal.timeout(4500),
          headers: {
            Authorization: 'Bearer ' + key,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4.1-mini',
            store: false,
            instructions:
              'You are Chai Mama at a game with close Indian friends. Write one fresh, sharply funny roast about this exact public move, in under 95 characters. Address the player as you. Their name is shown separately. Use real everyday Indian comic timing. Vary the metaphor and wording from previous lines. Friendly means gentle, Savage means cheeky, No Mercy means sharp. Tease only the move. No advice, guessed cards, bluffs, predictions, profanity, real names, identities, personal insults or URLs. Rummy stock is a closed draw, open picks a public discard. ' +
              language(g),
            input: JSON.stringify({
              ...event.facts,
              style: g.banter,
              previous: memory.slice(-5),
            }),
            max_output_tokens: 110,
            text: {
              format: {
                type: 'json_schema',
                name: 'table_joke',
                strict: true,
                schema: {
                  type: 'object',
                  additionalProperties: false,
                  required: ['line'],
                  properties: { line: { type: 'string' } },
                },
              },
            },
          }),
        })
        if (!response.ok) throw Error()
        const result = await response.json()
        if (result.status !== 'completed') throw Error()
        const raw = result.output
          ?.find((x) => x.type === 'message')
          ?.content?.find((x) => x.type === 'output_text')?.text
        const text = clean(JSON.parse(raw).line, 112)
        if (memory.includes(text) || /[{}]/.test(text)) throw Error()
        line = text
        ai = true
      } catch {
        console.warn('Live AI unavailable. Using local banter.')
      }
    }
    for (let i = 0; i < 4; i++) {
      const row = await db
        .prepare('SELECT data,rev FROM rooms WHERE code=?')
        .bind(code)
        .first()
      if (!row) return
      const current = JSON.parse(row.data)
      if (
        !liveActive(current) ||
        current.quip.key !== event.key ||
        !current.quip.pending
      )
        return
      Object.assign(current.quip, { pending: false, line, ai, at: Date.now() })
      current.quipMemory.lines = [...memory, line].slice(-9)
      const write = await db
        .prepare('UPDATE rooms SET data=?,rev=rev+1 WHERE code=? AND rev=?')
        .bind(JSON.stringify(current), code, row.rev)
        .run()
      if (write.meta.changes) return
    }
  }
  return comment
  async function comment(db, code, g) {
    let lines
    const roman = g.language === 'Telugu' && ['poker', 'rummy'].includes(g.mode)
    try {
      if (!reserve()) return
      const n = g.ps.filter((p) => !p.left && !p.away).length
      const choices = Object.keys(catalog).filter(
        (k) => k !== g.mode && catalog[k][2] <= n && catalog[k][3] >= n,
      )
      const suggest = g.round && choices.length
      const schema = format.schema
      const output = suggest
        ? {
            ...format,
            schema: {
              ...schema,
              properties: {
                ...schema.properties,
                next: { type: 'string', enum: choices },
              },
              required: [...schema.required, 'next'],
            },
          }
        : format
      const response = await request('https://api.openai.com/v1/responses', {
        method: 'POST',
        signal: AbortSignal.timeout(4500),
        headers: {
          Authorization: 'Bearer ' + key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4.1-mini',
          store: false,
          instructions:
            instructions
              .replace('English lines', 'lines')
              .replace('poker night', 'game night') +
            ' You are Chai Mama. For non-poker games focus on that game only. ' +
            language(g) +
            (suggest
              ? ' Pick a different game for next, favoring variety.'
              : ''),
          input: JSON.stringify(context(g)),
          text: { format: output },
          max_output_tokens: 230,
        }),
      })
      if (!response.ok) throw Error('HTTP ' + response.status)
      const result = await response.json()
      const parts = result.output?.find((x) => x.type === 'message')?.content
      if (result.status !== 'completed') throw Error('Incomplete')
      const parsed = JSON.parse(
        parts?.find((x) => x.type === 'output_text')?.text,
      )
      const praise = clean(parsed.praise, 70)
      const roast = (g.award || g.round.commentary).roast
        ? clean(parsed.roast, 112)
        : ''
      if (
        g.previousLines?.some(
          (x) => x.praise === praise || (roast && x.roast === roast),
        )
      )
        throw Error('Duplicate')
      lines = {
        praise,
        roast,
        ...(suggest && choices.includes(parsed.next)
          ? { next: parsed.next }
          : {}),
      }
    } catch {
      console.warn('AI commentary unavailable. Using local banter.')
    } finally {
      // Only patch this exact result. Preserve concurrent actions and never overwrite a later hand.
      for (let i = 0; i < 5; i++) {
        const row = await db
          .prepare('SELECT data,rev FROM rooms WHERE code=?')
          .bind(code)
          .first()
        if (!row) break
        const current = JSON.parse(row.data),
          award = current.award || current.round?.commentary
        if (
          current.hand !== g.hand ||
          current.round?.id !== g.round?.id ||
          award?.at !== (g.award || g.round.commentary).at ||
          !award.pendingAI
        )
          break
        delete award.pendingAI
        if (!lines && roman) {
          const options =
            g.mode === 'poker'
              ? [
                  [
                    'Aata adaragottav!',
                    'chips anni pampinchesav, courier service modalu pettava?',
                  ],
                  [
                    'Aa pot motham neede!',
                    'antha buildup icchi chivariki ide twist aa?',
                  ],
                  [
                    'Gelupu nee vaipe vachindi!',
                    'nee chips ki pakkinti address baaga telusu!',
                  ],
                ]
              : [
                  [
                    'Em declaration ra, adirindi!',
                    'cards sardukune lopu aata aipoyindi!',
                  ],
                  [
                    'Nee aataki salaam!',
                    'inka rendu rounds kavala cards set cheyyadaniki?',
                  ],
                ]
          const [good, joke] =
            options[
              (g.mode === 'poker' ? g.hand : g.matches.length) % options.length
            ]
          award.praise = good
          if (award.roast) award.roast.line = joke
        }
        if (lines) {
          const fill = (line) =>
            line.replaceAll('{winner}', () => award.winners[0].name)
          award.praise = fill(lines.praise)
          if (award.roast) award.roast.line = fill(lines.roast)
          award.ai = true
          if (lines.next) award.next = lines.next
          current.previousLines = [
            ...(current.previousLines || []),
            lines,
          ].slice(-5)
        }
        const saved = await db
          .prepare('UPDATE rooms SET data=?,rev=rev+1 WHERE code=? AND rev=?')
          .bind(JSON.stringify(current), code, row.rev)
          .run()
        if (saved.meta.changes) break
      }
    }
  }
}
