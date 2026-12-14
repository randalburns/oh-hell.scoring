// Row(s) of tappable numbers 0..max. `value` is the current selection,
// `highlight` marks a number worth noticing (e.g. the player's bid) and
// `disabled` lists numbers that can't be chosen.
export default function NumberPad({ max, value = null, highlight = null, disabled = [], inactive = false, onPick }) {
  const count = max + 1
  // One row up to 6 numbers, otherwise two even rows
  const cols = count <= 6 ? count : Math.ceil(count / 2)
  return (
    <div className={`num-pad ${inactive ? 'num-pad-inactive' : ''}`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {Array.from({ length: count }, (_, n) => (
        <button
          key={n} type="button"
          className={`num-pad-btn ${n === value ? 'num-pad-selected' : ''} ${n === highlight ? 'num-pad-highlight' : ''}`}
          disabled={inactive || disabled.includes(n)}
          onClick={() => onPick(n)}
        >{n}</button>
      ))}
    </div>
  )
}
