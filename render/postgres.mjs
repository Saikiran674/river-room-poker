import pg from 'pg'
export async function postgres(
  connectionString,
  db = new pg.Pool({ connectionString, max: 8 }),
) {
  await db.query(
    'CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER DEFAULT 0, updated BIGINT)',
  )
  await db.query(
    'CREATE TABLE IF NOT EXISTS voice_frames(room TEXT, sender TEXT, slot INTEGER, seq INTEGER, at BIGINT, body TEXT, PRIMARY KEY(room,sender,slot))',
  )
  return {
    prepare(sql) {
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
