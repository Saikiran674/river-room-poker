import { Server } from 'socket.io'
import { postgres } from './postgres.mjs'
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
import { handleRequest } from '../app/api/handler.ts'
import { openDatabase } from './database.mjs'

import { createCommentary } from './commentary.mjs'
const comment = createCommentary(process.env)
const db = process.env.DATABASE_URL ? await postgres(process.env.DATABASE_URL) : openDatabase(process.env.POKER_DB_PATH || ':memory:')
const root = new URL('../dist/render/', import.meta.url)
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml' }
const files = new Map()
for (const file of readdirSync(root, { recursive: true })) {
  const type = types[extname(file)]
  if (type) files.set('/' + file, { type, body: readFileSync(new URL(file, root)) })
}

const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method === 'GET' && path === '/api/banter') {
    return res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'})
      .end(JSON.stringify({available:!!comment}))
  }
  if (path === '/healthz') return res.end('ok')
  if (req.method === 'POST' && path === '/api') {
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
        if (size > 131072) return res.writeHead(413).end('{"error":"Request too large"}')
        chunks.push(chunk)
      }
      const request = new Request('http://localhost/api', { method: 'POST', body: Buffer.concat(chunks) })
      const reply = await handleRequest(request, db, comment)
      const body=await reply.text()
      const {code,type}=JSON.parse(Buffer.concat(chunks).toString())
      if(typeof code==='string'&&!['poll','audio','video','signal','voice'].includes(type)&&!JSON.parse(body).error)io.to('room:'+code).emit('refresh')
      return res.writeHead(reply.status).end(body)
    } catch {
      return res.writeHead(500).end('{"error":"Table unavailable. Please retry."}')
    }
  }
  const file = files.get(path === '/' ? '/index.html' : path)
  if (!file || !['GET','HEAD'].includes(req.method)) return res.writeHead(404).end()
  res.setHeader('Content-Type', file.type + '; charset=utf-8')
  res.end(file.body)
})
const io=new Server(server,{transports:['websocket']})
io.on('connection',async socket=>{
 try{
 const {code,id}=socket.handshake.auth
 if(typeof code==='string'&&typeof id==='string'){
 const row=await db.prepare('SELECT data FROM rooms WHERE code=?').bind(code).first()
 if(row&&JSON.parse(row.data).ps.some(p=>!p.left&&p.id===id))return socket.join('room:'+code)
 }
 }catch{}
 socket.disconnect(true)
})
server.listen(Number(process.env.PORT || 10000), '0.0.0.0', () => {
  console.log('Chips With Chai listening on port', server.address().port)
})
