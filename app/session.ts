let token = ''
export const setToken = (value: string) => {
  token = value
}
export const access = () => token
export const headers = () => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: 'Bearer ' + token } : {}),
})
export async function member(action: any) {
  const resp = await fetch('/api/account', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(action),
    signal: AbortSignal.timeout(12000),
  })
  const data = await resp.json()
  if (data.error) throw new Error(data.error)
  return data
}
