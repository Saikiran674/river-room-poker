import { X509Certificate } from 'node:crypto'
import { writeFileSync } from 'node:fs'

const caPath = new URL('./supabase-ca.pem', import.meta.url)
function sharedPool(url) {
  return url.hostname.endsWith('.pooler.supabase.com')
}

export function poolUrl(connectionString) {
  const url = new URL(connectionString)
  if (!sharedPool(url)) return connectionString
  url.searchParams.set('sslmode', 'verify-full')
  url.searchParams.set('sslrootcert', caPath.pathname)
  return url.href
}

export async function installCA(connectionString) {
  if (!connectionString || !sharedPool(new URL(connectionString))) return
  const response = await fetch(
    'https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt',
    { signal: AbortSignal.timeout(20000), redirect: 'error' },
  )
  if (!response.ok) throw new Error('Supabase CA download failed: ' + response.status)
  const cert = new X509Certificate(Buffer.from(await response.arrayBuffer()))
  if (!cert.ca || !cert.verify(cert.publicKey) || Date.parse(cert.validTo) <= Date.now())
    throw new Error('Invalid Supabase root CA')
  writeFileSync(caPath, cert.toString())
}
