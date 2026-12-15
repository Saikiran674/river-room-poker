import { installCA } from './pooler-ca.mjs'
await installCA(process.env.DATABASE_URL)
