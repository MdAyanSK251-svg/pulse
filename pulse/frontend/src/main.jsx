import { useEffect, useState, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const id = Math.random().toString(36).slice(2)
async function api(path, options = {}) {
  const res = await fetch('/api' + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Client-Id': id }
  })
  if (!res.ok) throw new Error(res.status)
  return res.json()
}

function App() {
  const [stats, setStats] = useState(null)
  const [trace, setTrace] = useState([])
  const [messages, setMessages] = useState([])
  const [form, setForm] = useState({ name: '', text: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => api('/messages').then(setMessages).catch(() => {}), [])

  useEffect(() => {
    let timer, stopped = false, tick = 0
    async function poll() {
      if (!document.hidden) {
        const t = performance.now()
        try {
          const s = await api('/stats')
          const ms = Math.round(performance.now() - t)
          setStats(s)
          setTrace(old => [...old.slice(-59), ms])
          if (tick++ % 3 === 0) load()
        } catch { setStats(null) }
      }
      if (!stopped) timer = setTimeout(poll, 2000)
    }
    poll()
    return () => { stopped = true; clearTimeout(timer) }
  }, [load])

  async function send(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await api('/messages', { method: 'POST', body: JSON.stringify(form) })
      setForm({ ...form, text: '' })
      load()
    } catch { setError('Message not sent. Fill in both fields and try again.') }
    setBusy(false)
  }

  const max = Math.max(100, ...trace)
  const points = trace.map((v, i) => `${i * 10},${110 - (v / max) * 100}`).join(' ')
  const field = key => ({
    value: form[key], required: true,
    onChange: e => setForm({ ...form, [key]: e.target.value })
  })

  return (
    <main>
      <header>
        <h1>Pulse</h1>
        <p role="status" className={stats ? 'up' : 'down'}>{stats ? 'API is online' : 'Connecting to API'}</p>
      </header>

      <section className="monitor">
        <p className="big">{trace.at(-1) ?? 0}<small> ms round trip</small></p>
        <svg viewBox="0 0 590 120" preserveAspectRatio="none" role="img" aria-label="Recent response times">
          <polyline points={points} />
        </svg>
        <dl>
          {[['People online', stats?.online], ['API requests', stats?.requests],
            ['Server time (avg ms)', stats?.avg_ms], ['Uptime (s)', stats?.uptime]].map(([k, v]) =>
            <div key={k}><dt>{k}</dt><dd>{v ?? '–'}</dd></div>)}
        </dl>
      </section>

      <section>
        <h2>Message wall</h2>
        <form onSubmit={send}>
          <input aria-label="Name" placeholder="Your name" maxLength={30} {...field('name')} />
          <input aria-label="Message" placeholder="Say something" maxLength={200} {...field('text')} />
          <button disabled={busy}>{busy ? 'Sending' : 'Send message'}</button>
        </form>
        {error && <p className="down">{error}</p>}
        <ul>
          {messages.map(m => <li key={m.id}><b>{m.name}</b><span>{m.text}</span></li>)}
          {!messages.length && <li>No messages yet. Send the first one.</li>}
        </ul>
      </section>
      <footer><a href="/docs">Try the API in the interactive docs</a></footer>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<App />)
