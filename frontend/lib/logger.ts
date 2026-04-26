import pino from 'pino'

// Production-grade frontend logger with optional remote logging
// Remote endpoint is configured via NEXT_PUBLIC_LOGS_ENDPOINT. If not provided,
// logs are kept locally and buffered for potential future sends.

// Endpoint configuration (browser-safe access)
const LOGS_ENDPOINT: string = (typeof window !== 'undefined'
  ? ((process as any)?.env?.NEXT_PUBLIC_LOGS_ENDPOINT ?? '')
  : '') as string;

// Local buffering for offline scenarios
type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal'
interface RemoteLog {
  level: LogLevel
  timestamp: string
  message?: string
  app?: string
  [key: string]: any
}

let logBuffer: RemoteLog[] = []
const MAX_BUFFER = 100

function persistLogs(logs: RemoteLog[]) {
  try {
    const existing = localStorage.getItem('drift_frontend_logs')
    const arr: RemoteLog[] = existing ? (JSON.parse(existing) as RemoteLog[]) : []
    arr.push(...logs)
    // Cap buffer size to avoid unbounded growth
    if (arr.length > 1000) arr.splice(0, arr.length - 1000)
    localStorage.setItem('drift_frontend_logs', JSON.stringify(arr))
  } catch {
    // Ignore storage errors
  }
}

function loadPersistedLogs(): RemoteLog[] {
  try {
    const existing = localStorage.getItem('drift_frontend_logs')
    return existing ? (JSON.parse(existing) as RemoteLog[]) : []
  } catch {
    return []
  }
}

function clearPersistedLogs() {
  try {
    localStorage.removeItem('drift_frontend_logs')
  } catch {
    // ignore
  }
}

async function flushLogs() {
  if (!LOGS_ENDPOINT) return
  // Flush any locally persisted logs first
  const persisted = loadPersistedLogs()
  if (persisted.length > 0) {
    logBuffer = persisted.concat(logBuffer)
    clearPersistedLogs()
  }
  if (logBuffer.length === 0) return

  const payload = logBuffer
  logBuffer = []

  try {
    const resp = await fetch(LOGS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    })
    if (!resp.ok) {
      // Re-buffer and persist locally on failure
      logBuffer = payload.concat(logBuffer)
      persistLogs(payload)
    } else {
      clearPersistedLogs()
    }
  } catch {
    // On network error, persist logs locally
    logBuffer = payload.concat(logBuffer)
    persistLogs(payload)
  }
}

function enqueueRemoteLog(rec: RemoteLog) {
  if (!LOGS_ENDPOINT) {
    // No remote endpoint configured; persist locally
    persistLogs([rec])
    return
  }
  logBuffer.push(rec)
  if (logBuffer.length >= MAX_BUFFER) {
    void flushLogs()
  }
}

// Runtime logger that writes to console (via pino) and optionally to remote
const sLogger = pino({ level: (process.env.NEXT_PUBLIC_LOG_LEVEL ?? 'info') as string })

function logAndBuffer(level: LogLevel, payload: any, message?: string) {
  const ts = new Date().toISOString()
  const logRecord: RemoteLog = { level, timestamp: ts, message, app: 'drift-frontend', ...payload }
  // Console log for immediate visibility
  sLogger[level](logRecord as any)
  // Remote buffering
  enqueueRemoteLog(logRecord)
}

// Initialize remote logging lifecycle in the browser
(function initRemoteLogging() {
  if (typeof window === 'undefined') return
  if (!LOGS_ENDPOINT) return
  // Flush on reconnect
  window.addEventListener('online', () => {
    void flushLogs()
  })
  // Periodic flush to keep logs flowing
  const FLUSH_INTERVAL_MS = 15000
  setInterval(() => {
    void flushLogs()
  }, FLUSH_INTERVAL_MS)
  // Attempt to flush before unload
  window.addEventListener('beforeunload', () => {
    void flushLogs()
  })
})()

const frontendLogger = {
  debug: (payload: any, message?: string) => logAndBuffer('debug', payload, message),
  info: (payload: any, message?: string) => logAndBuffer('info', payload, message),
  warn: (payload: any, message?: string) => logAndBuffer('warn', payload, message),
  error: (payload: any, message?: string) => logAndBuffer('error', payload, message),
  fatal: (payload: any, message?: string) => logAndBuffer('fatal', payload, message),
}

export { frontendLogger }
export default frontendLogger
