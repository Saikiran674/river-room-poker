import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'

// Expose the subset of D1 used by the shared game handler.
export function openDatabase(path = ':memory:') {
  const db = new DatabaseSync(path)
  const migrations = new URL('../drizzle/', import.meta.url)
  for (const file of readdirSync(migrations).filter(f => f.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, migrations), 'utf8'))
  }
  return {
    prepare(sql) {
      const stmt = db.prepare(sql)
      let args = []
      return {
        bind(...values) { args = values; return this },
        first() { return stmt.get(...args) },
        run() { return { meta: stmt.run(...args) } },
        all() { return { results: stmt.all(...args) } },
      }
    },
  }
}
