import { useEffect, useMemo, useState } from 'react'
import { EMPLOYEES, DIMENSIONS } from '../users.js'
import { getEmployeeReviews, getMonthReviews, monthLabel, monthStart, saveReview } from '../supabase.js'
import { callAI, computeDeltas } from '../ai.js'
import ScorePicker, { avg } from './ScorePicker.jsx'

const EMPTY = { output_quality: 0, attendance: 0, teamwork: 0 }

function lastMonths(n = 6) {
  const now = new Date()
  return Array.from({ length: n }, (_, i) => monthStart(new Date(now.getFullYear(), now.getMonth() - i, 1)))
}

export default function ManagerDashboard({ user }) {
  const months = useMemo(() => lastMonths(), [])
  const [month, setMonth] = useState(months[0])
  const [monthRows, setMonthRows] = useState([])
  const [selected, setSelected] = useState(EMPLOYEES[0])
  const [history, setHistory] = useState([])
  const [scores, setScores] = useState(EMPTY)
  const [notes, setNotes] = useState('')
  const [comment, setComment] = useState('')
  const [flags, setFlags] = useState([])
  const [aiUsed, setAiUsed] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null) // {kind, text}

  const reviewedIds = useMemo(() => new Set(monthRows.map((r) => r.employee_id)), [monthRows])

  const loadMonth = async (m) => {
    try {
      setMonthRows(await getMonthReviews(m))
    } catch (e) {
      setMsg({ kind: 'error', text: `Could not load reviews: ${e.message}` })
    }
  }

  useEffect(() => {
    loadMonth(month)
  }, [month])

  // load selected employee's history, then prefill the form if a review already exists for this month
  useEffect(() => {
    let alive = true
    setFlags([])
    setNotes('')
    setAiUsed(false)
    setMsg(null)
    getEmployeeReviews(selected.id)
      .then((rows) => {
        if (!alive) return
        setHistory(rows)
        const existing = rows.find((r) => r.month === month)
        if (existing) {
          setScores({
            output_quality: existing.output_quality,
            attendance: existing.attendance,
            teamwork: existing.teamwork,
          })
          setComment(existing.comment)
          setAiUsed(existing.ai_assisted)
        } else {
          setScores(EMPTY)
          setComment('')
        }
      })
      .catch((e) => alive && setMsg({ kind: 'error', text: `Could not load history: ${e.message}` }))
    return () => {
      alive = false
    }
  }, [selected.id, month])

  const scored = scores.output_quality && scores.attendance && scores.teamwork
  // most recent review strictly before the month being scored
  const previous = history.find((r) => r.month < month) || null
  const pastForAI = history.filter((r) => r.month !== month).slice(0, 6)

  const runAI = async () => {
    setAiBusy(true)
    setMsg(null)
    try {
      const out = await callAI('draft', {
        employeeName: selected.name,
        month: monthLabel(month),
        scores,
        notes,
        existingComment: comment,
        history: pastForAI,
        deltas: computeDeltas(scores, previous),
      })
      setComment(out.comment)
      setFlags(out.flags)
      setAiUsed(true)
    } catch (e) {
      setMsg({ kind: 'error', text: `AI assistant unavailable: ${e.message}. You can still write the comment yourself.` })
    } finally {
      setAiBusy(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!scored) return setMsg({ kind: 'error', text: 'Score all three dimensions (1–5).' })
    if (!comment.trim()) return setMsg({ kind: 'error', text: 'Add a written comment.' })
    setSaving(true)
    try {
      await saveReview({
        employee_id: selected.id,
        employee_name: selected.name,
        manager_id: user.id,
        manager_name: user.name,
        month,
        ...scores,
        comment: comment.trim(),
        ai_assisted: aiUsed,
      })
      setMsg({ kind: 'ok', text: `Review for ${selected.name} (${monthLabel(month)}) saved.` })
      await Promise.all([loadMonth(month), getEmployeeReviews(selected.id).then(setHistory)])
    } catch (err) {
      setMsg({ kind: 'error', text: `Save failed: ${err.message}` })
    } finally {
      setSaving(false)
    }
  }

  const alreadyReviewed = reviewedIds.has(selected.id)

  return (
    <div className="grid-2">
      <aside className="card">
        <div className="row between">
          <h3>Team</h3>
          <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Review month">
            {months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}</option>
            ))}
          </select>
        </div>
        <p className="muted small">
          {reviewedIds.size} of {EMPLOYEES.length} reviewed for {monthLabel(month)}
        </p>
        <div className="progress"><div style={{ width: `${(reviewedIds.size / EMPLOYEES.length) * 100}%` }} /></div>
        <ul className="emplist">
          {EMPLOYEES.map((emp) => (
            <li key={emp.id}>
              <button
                className={`emp ${selected.id === emp.id ? 'active' : ''}`}
                onClick={() => setSelected(emp)}
              >
                <span>{emp.name}</span>
                <span className={`dot ${reviewedIds.has(emp.id) ? 'done' : ''}`} title={reviewedIds.has(emp.id) ? 'Reviewed' : 'Pending'}>
                  {reviewedIds.has(emp.id) ? '✓' : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section>
        <form className="card" onSubmit={submit}>
          <div className="row between">
            <h3>
              {selected.name} <span className="muted">· {monthLabel(month)}</span>
            </h3>
            {alreadyReviewed && <span className="pill">Editing existing review</span>}
          </div>

          {previous && (
            <p className="muted small">
              Last review ({monthLabel(previous.month)}): quality {previous.output_quality}, attendance {previous.attendance}, teamwork {previous.teamwork}
            </p>
          )}

          <div className="scores">
            {DIMENSIONS.map((d) => (
              <ScorePicker
                key={d.key}
                label={d.label}
                value={scores[d.key]}
                onChange={(v) => setScores({ ...scores, [d.key]: v })}
              />
            ))}
          </div>

          <div className="assistant">
            <div className="row between">
              <strong>✨ Review assistant</strong>
              <button
                type="button"
                className="secondary"
                onClick={runAI}
                disabled={!scored || aiBusy || (!notes.trim() && !comment.trim())}
                title={!scored ? 'Score all three dimensions first' : ''}
              >
                {aiBusy ? 'Thinking…' : comment.trim() && !notes.trim() ? 'Polish & check' : 'Draft & check'}
              </button>
            </div>
            <label>
              Rough notes (bullets are fine)
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. shipped the invoice export early, missed 2 standups, helped Karan with onboarding"
              />
            </label>
            <p className="muted small">
              Drafts a comment from your notes only, then checks it against the scores and last months' history. You stay in control and can edit everything below.
            </p>
            {flags.length > 0 && (
              <ul className="flags">
                {flags.map((f, i) => (
                  <li key={i} className={`flag ${f.type}`}>
                    <b>{f.type}</b> {f.message}
                  </li>
                ))}
              </ul>
            )}
            {aiUsed && flags.length === 0 && !aiBusy && <p className="ok small">✓ No inconsistencies found.</p>}
          </div>

          <label>
            Written comment {aiUsed && <span className="pill ai">AI-assisted</span>}
            <textarea
              rows={6}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Feedback the employee will see in their timeline"
            />
          </label>

          {msg && <p className={msg.kind === 'ok' ? 'ok' : 'error'}>{msg.text}</p>}
          <div className="row end">
            <button className="primary" disabled={saving}>
              {saving ? 'Saving…' : alreadyReviewed ? 'Update review' : 'Submit review'}
            </button>
          </div>
        </form>

        {history.length > 0 && (
          <div className="card">
            <h3>Past reviews</h3>
            <ul className="mini">
              {history.map((r) => (
                <li key={r.id}>
                  <b>{monthLabel(r.month)}</b>
                  <span>Q {r.output_quality} · A {r.attendance} · T {r.teamwork} (avg {avg(r)})</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  )
}
