import { poolUrl } from "./pooler-ca.mjs"
import { readFileSync } from 'node:fs'
import pg from 'pg'
export async function postgres(
  connectionString,
  db = new pg.Pool({ connectionString: poolUrl(connectionString), max: 8 }),
) {
  if (!process.env.CHAI_MIGRATED) {
    await db.query(
      'CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER DEFAULT 0, updated BIGINT)',
    )
    await db.query(
      'CREATE TABLE IF NOT EXISTS voice_frames(room TEXT, sender TEXT, slot INTEGER, seq INTEGER, at BIGINT, body TEXT, PRIMARY KEY(room,sender,slot))',
    )
    // Supabase exposes public tables to its data API. Keep room state server-only.
    for (const table of ['rooms', 'voice_frames'])
      await db.query('ALTER TABLE ' + table + ' ENABLE ROW LEVEL SECURITY')
  }
  return {
    pool: db,
    async installAccounts() {
      await db.query(
        readFileSync(new URL('./accounts.sql', import.meta.url), 'utf8'),
      )
      await db.query(readFileSync(new URL('./experience.sql',import.meta.url),'utf8'))
    },
    prepare(sql) {
      if (
        process.env.CHAI_MIGRATED &&
        sql.startsWith('CREATE TABLE IF NOT EXISTS ')
      )
        return { run: async () => ({ meta: { changes: 0 } }) }
      let n = 0,
        params = []
      if (sql.startsWith('INSERT OR REPLACE'))
        sql =
          sql.replace('INSERT OR REPLACE', 'INSERT') +
          ' ON CONFLICT(room,sender,slot) DO UPDATE SET seq=excluded.seq, at=excluded.at, body=excluded.body'
      sql = sql.replace(/\?/g, () => '$' + ++n)
      const query = () => db.query(sql, params)
      return {
        bind(...values) {
          params = values
          return this
        },
        async first() {
          return (await query()).rows[0]
        },
        async run() {
          return { meta: { changes: (await query()).rowCount } }
        },
        async all() {
          return { results: (await query()).rows }
        },
      }
    },
  }
}
