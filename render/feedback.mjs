import { createHash } from 'node:crypto'
const limits = new Map()
export async function feedback(db, who, payload, address) {
  const text = typeof payload.text === 'string' ? payload.text.trim() : ''
  if (text.length < 10 || text.length > 1500)
    throw Error('Describe the problem in 10 to 1,500 characters.')
  const now = Date.now(),
    actor =
      who?.uid ||
      createHash('sha256')
        .update((address || 'guest')+'|'+String(payload.id||'').slice(0,36))
        .digest('hex')
  if (now - (limits.get(actor) || 0) < 60000)
    throw Error('Please wait a minute before sending another report.')
  const previous = await db
    .prepare(
      'SELECT id FROM feedback_reports WHERE actor=? AND created>? LIMIT 1',
    )
    .bind(actor, now - 60000)
    .first()
  if (previous)
    throw Error('Please wait a minute before sending another report.')
  limits.set(actor, now)
  if (limits.size > 5000)
    for (const [key, t] of limits) if (now - t > 60000) limits.delete(key)
  const details = payload.details || {},
    safe = {}
  for (const key of ['width', 'height', 'seq'])
    if (Number.isSafeInteger(details[key]) && details[key] >= 0)
      safe[key] = details[key]
  safe.browser = String(details.browser || '').slice(0, 220)
  safe.online = details.online === true
  const id = crypto.randomUUID()
  await db
    .prepare(
      'INSERT INTO feedback_reports(id,actor,created,room,mode,body,details) VALUES(?,?,?,?,?,?,?)',
    )
    .bind(
      id,
      actor,
      now,
      String(payload.code || '').slice(0, 7),
      String(payload.mode || 'home').slice(0, 24),
      text,
      JSON.stringify(safe),
    )
    .run()
  return { reference: id.slice(0, 8) }
}
