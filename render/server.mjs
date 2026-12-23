import {feedback} from './feedback.mjs'
import { gzipSync } from 'node:zlib'
import { accounts, accountConfig, AccountError } from './accounts.mjs'
import { Server } from 'socket.io'
import { postgres } from './postgres.mjs'
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
import { handleRequest } from '../app/api/handler.ts'
import { openDatabase } from './database.mjs'

import { createCommentary } from './commentary.mjs'
const comment = createCommentary(process.env)
const db = process.env.DATABASE_URL
  ? await postgres(process.env.DATABASE_URL)
  : openDatabase(process.env.POKER_DB_PATH || ':memory:')
const config = accountConfig(process.env)
if (config && !process.env.CHAI_MIGRATED) await db.installAccounts()
if (config) await db.pool.query('SELECT uid FROM chai.members LIMIT 0')
const club = config && accounts(db.pool, config, process.env.CHAI_ADMIN_ID)
const root = new URL('../dist/render/', import.meta.url)
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.hdr': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
}
const files = new Map()
for (const file of readdirSync(root, { recursive: true })) {
  const type = types[extname(file)]
  if (type) {
    const body = readFileSync(new URL(file, root))
    files.set('/' + file, {
      type,
      body,
      gzip: body.length > 512 ? gzipSync(body, { level: 6 }) : null,
    })
  }
}

const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method === 'GET' && path === '/api/config')
    return res
      .writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      .end(JSON.stringify(config || {}))
  if (req.method === 'GET' && path === '/api/banter') {
    return res
      .writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      .end(JSON.stringify({ available: !!comment }))
  }
  if (path === '/healthz') return res.end('ok')
  if (req.method === 'POST' && ['/api', '/api/account', '/api/feedback'].includes(path)) {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Type', 'application/json')
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
      return res.writeHead(415).end('{"error":"Expected JSON"}')
    }
    try {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 131072)
          return res.writeHead(413).end('{"error":"Request too large"}')
        chunks.push(chunk)
      }
      const who = await club?.identify(req.headers.authorization)
      if (path === '/api/feedback') {
        try { return res.end(JSON.stringify(await feedback(db, who, JSON.parse(Buffer.concat(chunks).toString()), req.socket.remoteAddress))) }
        catch(e) { return res.writeHead(400).end(JSON.stringify({error:e.message})) }
      }
      if (path === '/api/account') {
        if (!club) throw new AccountError('Accounts unavailable')
        const response = await club.action(
          who,
          JSON.parse(Buffer.concat(chunks).toString()),
        )
        if (response.staff) response.staff.ai = comment?.usage?.() || 0
        return res.end(JSON.stringify(response))
      }
      if (who && !who.member)
        throw new AccountError('Finish your profile first.')
      const payload = JSON.parse(Buffer.concat(chunks).toString())
      if (club && !who && ['create', 'join'].includes(payload.type)) {
        const exists = await db.pool.query(
          'SELECT 1 FROM chai.members WHERE handle=$1',
          [
            String(payload.name || '')
              .trim()
              .slice(0, 16)
              .toLowerCase(),
          ],
        )
        if (exists.rowCount)
          throw new AccountError(
            'That name belongs to an account. Sign in or use a different name.',
          )
      }
      const request = new Request('http://localhost/api', {
        method: 'POST',
        body: Buffer.concat(chunks),
      })
      const reply = await handleRequest(request, db, comment, who?.member)
      const body = await reply.text()
      const { code, type } = payload
      if (
        typeof code === 'string' &&
        !['poll', 'audio', 'video', 'signal', 'voice'].includes(type) &&
        !JSON.parse(body).error
      )
        io.to('room:' + code).emit('refresh')
      return res.writeHead(reply.status).end(body)
    } catch (e) {
      if (e instanceof AccountError)
        return res.writeHead(403).end(JSON.stringify({ error: e.message }))
      return res
        .writeHead(500)
        .end('{"error":"Table unavailable. Please retry."}')
    }
  }
  const file = files.get(path === '/' ? '/index.html' : path)
  if (!file || !['GET', 'HEAD'].includes(req.method))
    return res.writeHead(404).end()
  res.setHeader('Content-Type', file.type + '; charset=utf-8')
  res.setHeader('Vary', 'Accept-Encoding')
  res.setHeader(
    'Cache-Control',
    /^\/assets\/.+-[a-zA-Z0-9_-]{8}\.(js|css)$/.test(path)
      ? 'public, max-age=31536000, immutable'
      : // Big Wave art is requested with ?v=N; raise N in public/bigwave when it changes
        path.startsWith('/bigwave/assets/') || path.startsWith('/lfg/three-')
        ? 'public, max-age=2592000'
        : 'no-cache',
  )
  const zipped =
    file.gzip &&
    /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers['accept-encoding'] || '')
  if (zipped) res.setHeader('Content-Encoding', 'gzip')
  res.end(zipped ? file.gzip : file.body)
})
const io = new Server(server, {
  transports: ['websocket'],
  maxHttpBufferSize: 20000,
})
io.on('connection', async (socket) => {
  try {
    const { code, id: guest, token } = socket.handshake.auth
    const user = token ? await club?.identify('Bearer ' + token) : null
    const id = user?.member
      ? 'member:' + user.uid
      : typeof guest === 'string' && /^[a-f0-9-]{36}$/.test(guest)
        ? guest
        : null
    if (typeof code === 'string' && typeof id === 'string') {
      const row = await db
        .prepare('SELECT data FROM rooms WHERE code=?')
        .bind(code)
        .first()
      const seat =
        row && JSON.parse(row.data).ps.find((p) => !p.left && p.id === id)
      if (seat) {
        // Live positions (Big Wave and LFG) go straight to the room and are never stored.
        // Friends are told the seat's name, never its private id.
        let last = 0
        socket.on('surf', (pose) => {
          const now = Date.now()
          if (
            now - last < 45 ||
            !Array.isArray(pose) ||
            pose.length !== 13 ||
            !pose.every((n) => Number.isFinite(n) && Math.abs(n) < 1e7)
          )
            return
          last = now
          socket.to('room:' + code).volatile.emit('surf', seat.name, pose)
        })
        return socket.join('room:' + code)
      }
    }
  } catch {}
  socket.disconnect(true)
})
server.listen(Number(process.env.PORT || 10000), '0.0.0.0', () => {
  console.log('Chips With Chai listening on port', server.address().port)
})
