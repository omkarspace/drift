export async function fetchJson(url: string, options: RequestInit = {}) {
  const resp = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  })
  if (!resp.ok) {
    // Try to parse error body if available
    try {
      const err = await resp.text()
      throw new Error(`HTTP ${resp.status}: ${err}`)
    } catch (_) {
      throw new Error(`HTTP ${resp.status}`)
    }
  }
  try {
    return await resp.json()
  } catch {
    return null
  }
}
