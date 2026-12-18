export default function ScorePicker({ label, value, onChange }) {
  return (
    <div className="scorepicker">
      <span className="sp-label">{label}</span>
      <div className="sp-row" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            className={`sp-btn ${value === n ? 'on' : ''}`}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}

export function avg(r) {
  return ((r.output_quality + r.attendance + r.teamwork) / 3).toFixed(1)
}
