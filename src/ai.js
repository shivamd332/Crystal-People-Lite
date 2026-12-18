// Thin client for the /api/ai serverless function (the Groq key never reaches the browser).
export async function callAI(action, payload) {
  const r = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload }),
  })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(body.error || 'AI request failed')
  return body
}

// Deterministic maths is done here, not by the model, so the AI only has to reason about it.
export function computeDeltas(scores, lastReview) {
  if (!lastReview) return null
  return {
    output_quality: scores.output_quality - lastReview.output_quality,
    attendance: scores.attendance - lastReview.attendance,
    teamwork: scores.teamwork - lastReview.teamwork,
  }
}
