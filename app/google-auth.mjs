const returnKey = 'chai-google-return'
export async function googleAvailable(cfg, request = fetch) {
  try {
    const response = await request(cfg.url + '/auth/v1/settings', {
      headers: { apikey: cfg.key }, signal: AbortSignal.timeout(5000),
    })
    return response.ok && (await response.json()).external?.google === true
  } catch { return false }
}
export async function startGoogle(client, location, storage) {
  const table = new URLSearchParams(location.search).get('table')
  storage.setItem(returnKey, JSON.stringify({ table: /^[A-Z0-9]{7}$/.test(table || '') ? table : '', at: Date.now() }))
  const result = await client.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + '/', queryParams: { prompt: 'select_account' } },
  })
  if (result.error) { storage.removeItem(returnKey); throw result.error }
}
export function finishGoogleReturn(location, history, storage) {
  const params = new URLSearchParams(location.search)
  const hash = new URLSearchParams(location.hash.slice(1))
  const callback = params.has('code') || params.has('error') || hash.has('error')
  if (!callback) return false
  let saved
  try { saved = JSON.parse(storage.getItem(returnKey) || 'null') } catch {}
  if (!saved) return false
  storage.removeItem(returnKey)
  const table = /^[A-Z0-9]{7}$/.test(saved.table || '') && Date.now() - saved.at < 900000 ? saved.table : ''
  // The SDK handles PKCE before this is called. Remove callback parameters afterwards.
  history.replaceState(null, '', '/' + (table ? '?table=' + table : ''))
  return true
}
