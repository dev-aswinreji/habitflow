import { useEffect, useMemo, useState } from 'react'
import './index.css'

const todayKey = () => new Date().toISOString().slice(0, 10)
const STORAGE_KEY = 'habitflow:data:v1'

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { habits: [], completions: {} }
    return JSON.parse(raw)
  } catch {
    return { habits: [], completions: {} }
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function computeStreak(completions, habitId) {
  let streak = 0
  const d = new Date()
  while (true) {
    const key = d.toISOString().slice(0, 10)
    if (completions[key] && completions[key][habitId]) {
      streak += 1
      d.setDate(d.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}

export default function App() {
  const [data, setData] = useState(() => loadData())
  const [name, setName] = useState('')
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [canInstall, setCanInstall] = useState(false)
  const [range, setRange] = useState(30)

  useEffect(() => saveData(data), [data])

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setCanInstall(true)
    }
    window.addEventListener('beforeinstallprompt', handler)
    window.addEventListener('appinstalled', () => setCanInstall(false))
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
    setCanInstall(false)
  }

  const today = todayKey()
  const todayCompletions = data.completions[today] || {}

  const addHabit = (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const newHabit = { id: crypto.randomUUID(), name: trimmed, createdAt: Date.now() }
    setData({ ...data, habits: [newHabit, ...data.habits] })
    setName('')
  }

  const toggleHabit = (habitId) => {
    const day = todayKey()
    const dayMap = { ...(data.completions[day] || {}) }
    if (dayMap[habitId]) delete dayMap[habitId]
    else dayMap[habitId] = true
    setData({
      ...data,
      completions: { ...data.completions, [day]: dayMap }
    })
  }

  const removeHabit = (habitId) => {
    const habits = data.habits.filter(h => h.id !== habitId)
    const completions = { ...data.completions }
    Object.keys(completions).forEach((day) => {
      if (completions[day][habitId]) {
        const copy = { ...completions[day] }
        delete copy[habitId]
        completions[day] = copy
      }
    })
    setData({ habits, completions })
  }

  const stats = useMemo(() => {
    const total = data.habits.length
    const done = data.habits.filter(h => todayCompletions[h.id]).length
    return { total, done }
  }, [data.habits, todayCompletions])

  const analytics = useMemo(() => {
    const days = []
    const d = new Date()
    for (let i = 0; i < range; i++) {
      const key = d.toISOString().slice(0, 10)
      days.push(key)
      d.setDate(d.getDate() - 1)
    }

    const perHabit = data.habits.map(h => {
      let count = 0
      days.forEach(day => {
        if (data.completions[day]?.[h.id]) count += 1
      })
      return { ...h, count }
    })

    const totalPossible = data.habits.length * range
    const totalDone = perHabit.reduce((acc, h) => acc + h.count, 0)
    const overallRate = totalPossible ? Math.round((totalDone / totalPossible) * 100) : 0

    return { days, perHabit, totalDone, totalPossible, overallRate }
  }, [data.habits, data.completions, range])

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>HabitFlow</h1>
          <p className="muted">Daily habits. Offline. Streaks that stick.</p>
        </div>
        <div className="today">
          <div className="date">{today}</div>
          <div className="progress">{stats.done}/{stats.total} done</div>
          {canInstall && (
            <button className="install" onClick={handleInstall}>Install App</button>
          )}
        </div>
      </header>

      <section className="card">
        <form onSubmit={addHabit} className="form">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Add a habit (e.g., Drink water)"
          />
          <button type="submit">Add</button>
        </form>
      </section>

      <section className="list">
        {data.habits.length === 0 && (
          <div className="empty">No habits yet. Add your first one.</div>
        )}

        {data.habits.map((h) => {
          const isDone = !!todayCompletions[h.id]
          const streak = computeStreak(data.completions, h.id)
          return (
            <div key={h.id} className={`item ${isDone ? 'done' : ''}`}>
              <button className="check" onClick={() => toggleHabit(h.id)}>
                {isDone ? '✓' : ''}
              </button>
              <div className="info">
                <div className="name">{h.name}</div>
                <div className="meta">
                  <span className="streak">🔥 {streak} day streak</span>
                </div>
              </div>
              <button className="remove" onClick={() => removeHabit(h.id)}>✕</button>
            </div>
          )
        })}
      </section>

      <section className="card analytics">
        <div className="analytics-header">
          <h2>Analytics</h2>
          <div className="range">
            <button className={range === 7 ? 'active' : ''} onClick={() => setRange(7)}>7d</button>
            <button className={range === 30 ? 'active' : ''} onClick={() => setRange(30)}>30d</button>
            <button className={range === 365 ? 'active' : ''} onClick={() => setRange(365)}>365d</button>
          </div>
        </div>

        <div className="overall">
          <div>
            <div className="label">Overall completion</div>
            <div className="big">{analytics.overallRate}%</div>
            <div className="muted">{analytics.totalDone} / {analytics.totalPossible} check‑ins</div>
          </div>
          <div className="bar">
            <div className="fill" style={{ width: `${analytics.overallRate}%` }} />
          </div>
        </div>

        <div className="per-habit">
          {analytics.perHabit.map(h => {
            const pct = range ? Math.round((h.count / range) * 100) : 0
            return (
              <div key={h.id} className="habit-row">
                <div className="left">
                  <div className="name">{h.name}</div>
                  <div className="muted">{h.count} / {range} days</div>
                </div>
                <div className="bar">
                  <div className="fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="pct">{pct}%</div>
              </div>
            )
          })}
        </div>
      </section>

      <footer className="footer">
        <span>Install from your browser menu → “Add to Home Screen”.</span>
      </footer>
    </div>
  )
}
