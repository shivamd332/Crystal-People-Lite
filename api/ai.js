// Vercel serverless function. Keeps the Groq API key off the browser.
// POST /api/ai  { action: 'draft' | 'summary', payload: {...} }

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'

const DRAFT_SYSTEM = `You are a careful HR writing assistant helping a manager write a monthly performance review for one employee, and auditing that review before it is submitted.

Rules for "comment":
- Write 3 to 5 sentences, second person ("you"), warm but direct.
- Use ONLY facts present in the manager's notes, the scores, and the review history. Never invent incidents, projects, numbers or praise.
- Include one specific strength, one specific area to improve, and one concrete next step for next month.
- If the notes are thin, write less rather than padding with generic filler.

Rules for "flags" (the audit). Return 0 to 4 flags, only when genuinely warranted:
- "inconsistency": scores contradict the notes (e.g. attendance 5 but notes mention repeated absences) or the comment tone contradicts the scores.
- "trend": a dimension moved 2 or more points versus last month, or has fallen for 3 months. Mention the dimension and the numbers.
- "vague": notes are too thin for the employee to act on; say what detail to add.
- "bias": wording that judges personality or personal traits rather than observable work.
Each flag: { "type": string, "message": one short sentence addressed to the manager }.
If everything looks consistent, return an empty flags array. Do not pad.

Respond with ONLY JSON: {"comment": string, "flags": [{"type": string, "message": string}]}`

const SUMMARY_SYSTEM = `You are a supportive career coach. You are given one employee's monthly review history (scores 1-5 for output quality, attendance, teamwork, plus manager comments). Summarise it for the employee.

Rules:
- Use ONLY the data provided. Do not invent events. If there are fewer than 2 reviews, say there is not enough history for a trend.
- Be honest: name real declines as well as improvements, kindly and without exaggeration.
- Address the employee as "you".

Respond with ONLY JSON:
{"trend": "improving" | "steady" | "declining" | "not_enough_data",
 "summary": 2-3 sentences,
 "strengths": [up to 2 short strings],
 "focus_next_month": one concrete, actionable sentence}`

function clip(s, n) {
  return String(s ?? '').slice(0, n)
}

function cleanHistory(history) {
  return (Array.isArray(history) ? history : []).slice(0, 12).map((h) => ({
    month: clip(h.month, 10),
    output_quality: Number(h.output_quality),
    attendance: Number(h.attendance),
    teamwork: Number(h.teamwork),
    comment: clip(h.comment, 600),
  }))
}

async function callGroq(system, user) {
  const key = process.env.GROQ_API_KEY
  if (!key) throw Object.assign(new Error('GROQ_API_KEY is not configured on the server'), { status: 500 })

  const r = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 700,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  })
  if (!r.ok) {
    const t = await r.text()
    throw Object.assign(new Error(`AI provider error (${r.status}): ${t.slice(0, 200)}`), { status: 502 })
  }
  const data = await r.json()
  const text = data?.choices?.[0]?.message?.content ?? '{}'
  try {
    return JSON.parse(text)
  } catch {
    throw Object.assign(new Error('AI returned malformed JSON'), { status: 502 })
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  try {
    const { action, payload = {} } = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}

    if (action === 'draft') {
      const scores = payload.scores || {}
      const input = {
        employee: clip(payload.employeeName, 80),
        month: clip(payload.month, 10),
        scores: {
          output_quality: Number(scores.output_quality),
          attendance: Number(scores.attendance),
          teamwork: Number(scores.teamwork),
        },
        manager_notes: clip(payload.notes, 1500),
        manager_draft_comment: clip(payload.existingComment, 1500),
        previous_reviews_newest_first: cleanHistory(payload.history),
        computed_change_vs_last_month: payload.deltas || null,
      }
      const out = await callGroq(DRAFT_SYSTEM, JSON.stringify(input))
      return res.status(200).json({
        comment: clip(out.comment, 2000),
        flags: (Array.isArray(out.flags) ? out.flags : []).slice(0, 4).map((f) => ({
          type: clip(f.type, 20),
          message: clip(f.message, 300),
        })),
      })
    }

    if (action === 'summary') {
      const input = {
        employee: clip(payload.employeeName, 80),
        reviews_newest_first: cleanHistory(payload.history),
      }
      const out = await callGroq(SUMMARY_SYSTEM, JSON.stringify(input))
      return res.status(200).json({
        trend: clip(out.trend, 20),
        summary: clip(out.summary, 800),
        strengths: (Array.isArray(out.strengths) ? out.strengths : []).slice(0, 2).map((s) => clip(s, 120)),
        focus_next_month: clip(out.focus_next_month, 300),
      })
    }

    return res.status(400).json({ error: 'Unknown action' })
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message || 'Server error' })
  }
}
