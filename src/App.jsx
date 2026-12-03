import { useEffect, useMemo, useRef, useState } from 'react'
import { WORKOUTS, DEFAULT_MAXES, LIFT_NAMES, PERCENTAGES, calcLoad, restSeconds } from './data.js'

const STORAGE_KEY = 'myworkout:v1'

function todayISO() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('it-IT', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const s = JSON.parse(raw)
      return { sessions: {}, ...s, maxes: { ...DEFAULT_MAXES, ...(s.maxes || {}) } }
    }
  } catch {
    /* ignore */
  }
  return { sessions: {}, maxes: { ...DEFAULT_MAXES } }
}

function allExercises(workout) {
  return workout.sections.flatMap((s) => s.exercises)
}

function sessionProgress(session) {
  const workout = WORKOUTS.find((w) => w.id === session.workoutId)
  if (!workout) return { done: 0, total: 0 }
  let done = 0
  let total = 0
  for (const ex of allExercises(workout)) {
    total += ex.sets
    done += (session.done?.[ex.id] || []).filter(Boolean).length
  }
  return { done, total }
}

function fmtKg(n) {
  return `${String(n).replace('.', ',')} kg`
}

function loadText(ex, maxes) {
  if (!ex.calc) return ex.load
  const values = ex.calc.pct.map((p) => calcLoad(ex.calc.lift, p, maxes))
  if (ex.calc.lift === 'trazioni') {
    const v = values[0]
    if (v >= 0) return `${ex.load} → zavorra ${fmtKg(v)}`
    return `${ex.load} → assistenza ${fmtKg(Math.abs(v))}`
  }
  return `${ex.load} → ${values.map((v) => String(v).replace('.', ',')).join(' / ')} kg`
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

/* ---------------- Timer di recupero ---------------- */

function RestTimer({ timer, onClose }) {
  const [now, setNow] = useState(Date.now())
  const notified = useRef(false)

  useEffect(() => {
    notified.current = false
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [timer])

  const remaining = Math.max(0, Math.ceil((timer.end - now) / 1000))

  useEffect(() => {
    if (remaining === 0 && !notified.current) {
      notified.current = true
      if (navigator.vibrate) navigator.vibrate([300, 150, 300])
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)()
        const osc = ctx.createOscillator()
        osc.frequency.value = 880
        osc.connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.4)
      } catch {
        /* ignore */
      }
    }
  }, [remaining])

  const pct = 100 - (remaining / timer.total) * 100

  return (
    <div className={`timer ${remaining === 0 ? 'timer-done' : ''}`}>
      <div className="timer-bar" style={{ width: `${pct}%` }} />
      <div className="timer-content">
        <div>
          <div className="timer-label">Recupero · {timer.label}</div>
          <div className="timer-time">{remaining === 0 ? 'Vai! 💪' : fmtTime(remaining)}</div>
        </div>
        <button className="btn btn-ghost" onClick={onClose}>
          {remaining === 0 ? 'Chiudi' : 'Stop'}
        </button>
      </div>
    </div>
  )
}

/* ---------------- Card esercizio ---------------- */

function ExerciseCard({ ex, sets, note, maxes, onToggle, onToggleAll, onNote, onRest }) {
  const doneCount = sets.filter(Boolean).length
  const complete = doneCount === ex.sets
  const rest = restSeconds(ex.setRest)
  const [showNote, setShowNote] = useState(Boolean(note))
  const label = ex.setLabel || 'Serie'

  return (
    <div className={`card ${complete ? 'card-done' : ''}`}>
      <div className="card-head">
        <button
          className={`check-big ${complete ? 'on' : ''}`}
          onClick={onToggleAll}
          aria-label={complete ? 'Segna come non completato' : 'Segna tutto completato'}
        >
          {complete ? '✓' : ''}
        </button>
        <div className="card-title">
          <div className="ex-name">{ex.name}</div>
          <div className="ex-meta">
            {ex.sets > 1 && (
              <span className="chip">
                {ex.sets} {label === 'Ciclo' ? 'cicli' : 'serie'}
              </span>
            )}
            {ex.reps && <span className="chip">{ex.sets > 1 && label !== 'Ciclo' ? `× ${ex.reps}` : ex.reps}</span>}
            {ex.setRest && <span className="chip chip-muted">⏱ {ex.setRest}</span>}
          </div>
        </div>
      </div>

      {(ex.load || ex.repRest) && (
        <div className="ex-details">
          {ex.load && (
            <div>
              <span className="muted">Carico:</span> <strong>{loadText(ex, maxes)}</strong>
            </div>
          )}
          {ex.repRest && (
            <div>
              <span className="muted">Rec. rep:</span> {ex.repRest}
            </div>
          )}
        </div>
      )}

      {ex.sub && (
        <ol className="sub-list">
          {ex.sub.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}

      <div className="sets">
        {sets.map((d, i) => (
          <button
            key={i}
            className={`set ${d ? 'on' : ''}`}
            onClick={() => {
              onToggle(i)
              if (!d && rest && i < ex.sets - 1) onRest(rest, ex.name)
            }}
          >
            {ex.sets === 1 ? (d ? '✓ Fatto' : 'Fatto') : `${d ? '✓ ' : ''}${label} ${i + 1}`}
          </button>
        ))}
      </div>

      <div className="card-actions">
        {rest > 0 && (
          <button className="link" onClick={() => onRest(rest, ex.name)}>
            ⏱ Avvia recupero ({ex.setRest})
          </button>
        )}
        <button className="link" onClick={() => setShowNote((v) => !v)}>
          📝 {note ? 'Nota' : 'Aggiungi nota'}
        </button>
      </div>
      {showNote && (
        <textarea
          className="note"
          placeholder="Es. carico usato, sensazioni..."
          value={note || ''}
          onChange={(e) => onNote(e.target.value)}
          rows={2}
        />
      )}
    </div>
  )
}

/* ---------------- Vista allenamento ---------------- */

function TrainView({ state, setState, onRest }) {
  const [date, setDate] = useState(todayISO())
  const session = state.sessions[date]
  const [selectedId, setSelectedId] = useState(session?.workoutId || guessNextWorkout(state))

  useEffect(() => {
    const s = state.sessions[date]
    if (s) setSelectedId(s.workoutId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date])

  const workout = WORKOUTS.find((w) => w.id === selectedId)
  const current = session && session.workoutId === selectedId ? session : null

  function update(fn) {
    setState((prev) => {
      const prevSession =
        prev.sessions[date]?.workoutId === selectedId
          ? prev.sessions[date]
          : { workoutId: selectedId, done: {}, notes: {} }
      const next = fn(structuredClone(prevSession))
      const sessions = { ...prev.sessions, [date]: next }
      const { done } = sessionProgress(next)
      const hasNotes = Object.values(next.notes || {}).some((n) => n && n.trim())
      if (done === 0 && !hasNotes) delete sessions[date]
      return { ...prev, sessions }
    })
  }

  function getSets(ex) {
    const arr = current?.done?.[ex.id] || []
    return Array.from({ length: ex.sets }, (_, i) => Boolean(arr[i]))
  }

  const progress = current ? sessionProgress(current) : { done: 0, total: allExercises(workout).reduce((a, e) => a + e.sets, 0) }
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0

  function switchWorkout(id) {
    if (session && session.workoutId !== id && sessionProgress(session).done > 0) {
      if (!confirm(`Hai già dei progressi su ${WORKOUTS.find((w) => w.id === session.workoutId).name} per questo giorno. Cambiando scheda verranno sovrascritti appena segni un esercizio. Continuare?`)) return
    }
    setSelectedId(id)
  }

  return (
    <>
      <div className="toolbar">
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="date" />
        <div className="seg">
          {WORKOUTS.map((w) => (
            <button key={w.id} className={w.id === selectedId ? 'on' : ''} onClick={() => switchWorkout(w.id)}>
              {w.name}
            </button>
          ))}
        </div>
      </div>

      <div className="progress">
        <div className="progress-text">
          <span>{formatDate(date)}</span>
          <span>
            {progress.done}/{progress.total} · {pct}%
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {workout.sections.map((section) => (
        <section key={section.title}>
          <h2 className="section-title">{section.title}</h2>
          {section.exercises.map((ex) => {
            const sets = getSets(ex)
            return (
              <ExerciseCard
                key={ex.id}
                ex={ex}
                sets={sets}
                note={current?.notes?.[ex.id]}
                maxes={state.maxes}
                onRest={onRest}
                onToggle={(i) =>
                  update((s) => {
                    const arr = getSets(ex)
                    arr[i] = !arr[i]
                    s.done = { ...s.done, [ex.id]: arr }
                    return s
                  })
                }
                onToggleAll={() =>
                  update((s) => {
                    const all = getSets(ex).every(Boolean)
                    s.done = { ...s.done, [ex.id]: Array(ex.sets).fill(!all) }
                    return s
                  })
                }
                onNote={(text) =>
                  update((s) => {
                    s.notes = { ...(s.notes || {}), [ex.id]: text }
                    return s
                  })
                }
              />
            )
          })}
        </section>
      ))}

      {current && (
        <button
          className="btn btn-danger-ghost full"
          onClick={() => {
            if (confirm('Azzerare l\'allenamento di questo giorno?')) {
              setState((prev) => {
                const sessions = { ...prev.sessions }
                delete sessions[date]
                return { ...prev, sessions }
              })
            }
          }}
        >
          Azzera questo giorno
        </button>
      )}
    </>
  )
}

function guessNextWorkout(state) {
  const dates = Object.keys(state.sessions).sort()
  const last = dates.filter((d) => d < todayISO()).pop()
  if (!last) return WORKOUTS[0].id
  const idx = WORKOUTS.findIndex((w) => w.id === state.sessions[last].workoutId)
  return WORKOUTS[(idx + 1) % WORKOUTS.length].id
}

/* ---------------- Storico ---------------- */

function HistoryView({ state }) {
  const dates = Object.keys(state.sessions).sort().reverse()
  const [open, setOpen] = useState(null)

  if (!dates.length) {
    return <p className="empty">Nessun allenamento registrato. Inizia dalla tab "Allenamento"!</p>
  }

  return (
    <div>
      <p className="muted small">{dates.length} allenamenti registrati</p>
      {dates.map((d) => {
        const s = state.sessions[d]
        const w = WORKOUTS.find((x) => x.id === s.workoutId)
        const { done, total } = sessionProgress(s)
        const pct = total ? Math.round((done / total) * 100) : 0
        return (
          <div key={d} className="card history" onClick={() => setOpen(open === d ? null : d)}>
            <div className="history-row">
              <div>
                <div className="ex-name">{formatDate(d)}</div>
                <div className="muted small">{w?.name}</div>
              </div>
              <div className={`badge ${pct === 100 ? 'badge-ok' : ''}`}>{pct}%</div>
            </div>
            {open === d && w && (
              <ul className="history-list">
                {allExercises(w).map((ex) => {
                  const c = (s.done?.[ex.id] || []).filter(Boolean).length
                  return (
                    <li key={ex.id}>
                      <span>{c === ex.sets ? '✅' : c > 0 ? '🟡' : '⬜️'}</span> {ex.name}{' '}
                      <span className="muted">
                        ({c}/{ex.sets})
                      </span>
                      {s.notes?.[ex.id] && <div className="muted small note-view">📝 {s.notes[ex.id]}</div>}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- Massimali ---------------- */

function MaxesView({ state, setState }) {
  const { maxes } = state
  const fileRef = useRef(null)

  function setMax(key, value) {
    const v = parseFloat(String(value).replace(',', '.'))
    setState((prev) => ({ ...prev, maxes: { ...prev.maxes, [key]: Number.isNaN(v) ? 0 : v } }))
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `myworkout-backup-${todayISO()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function importData(file) {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        if (!data.sessions) throw new Error('formato non valido')
        if (confirm('Sostituire i dati attuali con quelli del backup?')) {
          setState({ sessions: data.sessions, maxes: { ...DEFAULT_MAXES, ...(data.maxes || {}) } })
        }
      } catch (e) {
        alert('File non valido: ' + e.message)
      }
    }
    reader.readAsText(file)
  }

  return (
    <div>
      <h2 className="section-title">Massimali</h2>
      <div className="card">
        <div className="max-grid">
          <label>
            <span>Peso corporeo (BW)</span>
            <input type="number" inputMode="decimal" value={maxes.bw} onChange={(e) => setMax('bw', e.target.value)} />
          </label>
          {Object.keys(LIFT_NAMES).map((k) => (
            <label key={k}>
              <span>{LIFT_NAMES[k]}</span>
              <input type="number" inputMode="decimal" value={maxes[k]} onChange={(e) => setMax(k, e.target.value)} />
            </label>
          ))}
        </div>
        <p className="muted small">
          Trazioni: (BW + 1RM) × % − BW = peso zavorra (se negativo = assistenza).
        </p>
      </div>

      <h2 className="section-title">Tabella carichi (kg)</h2>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>%</th>
              {Object.keys(LIFT_NAMES).map((k) => (
                <th key={k}>{LIFT_NAMES[k].split(' ')[0]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERCENTAGES.map((p) => (
              <tr key={p}>
                <td>
                  <strong>{p}%</strong>
                </td>
                {Object.keys(LIFT_NAMES).map((k) => {
                  const v = calcLoad(k, p, maxes)
                  return (
                    <td key={k} className={v < 0 ? 'neg' : ''}>
                      {String(v).replace('.', ',')}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="section-title">Backup dati</h2>
      <div className="card">
        <p className="muted small">
          I dati sono salvati solo su questo dispositivo/browser. Esporta un backup per non perderli o per spostarli su un altro telefono.
        </p>
        <div className="row">
          <button className="btn" onClick={exportData}>
            Esporta
          </button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            Importa
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => e.target.files[0] && importData(e.target.files[0])}
          />
        </div>
      </div>
    </div>
  )
}

/* ---------------- App ---------------- */

export default function App() {
  const [state, setState] = useState(loadState)
  const [tab, setTab] = useState('train')
  const [timer, setTimer] = useState(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const count = useMemo(() => Object.keys(state.sessions).length, [state.sessions])

  return (
    <div className={`app ${timer ? 'has-timer' : ''}`}>
      <header className="header">
        <h1>💪 Scheda Dave</h1>
        <nav className="tabs">
          <button className={tab === 'train' ? 'on' : ''} onClick={() => setTab('train')}>
            Allenamento
          </button>
          <button className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>
            Storico {count > 0 && <span className="count">{count}</span>}
          </button>
          <button className={tab === 'maxes' ? 'on' : ''} onClick={() => setTab('maxes')}>
            Massimali
          </button>
        </nav>
      </header>

      <main>
        {tab === 'train' && (
          <TrainView
            state={state}
            setState={setState}
            onRest={(sec, label) => setTimer({ end: Date.now() + sec * 1000, total: sec, label })}
          />
        )}
        {tab === 'history' && <HistoryView state={state} />}
        {tab === 'maxes' && <MaxesView state={state} setState={setState} />}
      </main>

      {timer && <RestTimer timer={timer} onClose={() => setTimer(null)} />}
    </div>
  )
}
