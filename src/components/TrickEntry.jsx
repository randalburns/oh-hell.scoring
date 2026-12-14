import { useState } from 'react'
import NumberPad from './NumberPad'
import { roundScore, nextUnfilled } from '../gameLogic'
import { useDigitKeys } from '../useDigitKeys'
import { useScrollToRow } from '../useScrollToRow'

export default function TrickEntry({ players, playerOrder, dealerIdx, cardCount, bids, onConfirm, onCancel }) {
  // Only what has been entered by hand; null = not entered
  const [entered, setEntered] = useState(() => Array(players.length).fill(null))
  // The player the number pad currently applies to; advances after each pick
  const [active, setActive] = useState(playerOrder[0])

  // Tricks must add up to the cards dealt, so once a single player is left
  // their count is whatever remains
  const missing = playerOrder.filter(pi => entered[pi] === null)
  const enteredSum = entered.reduce((s, t) => s + (t ?? 0), 0)
  const autoIdx = missing.length === 1 && enteredSum <= cardCount ? missing[0] : null
  const tricks = entered.map((t, i) => i === autoIdx ? cardCount - enteredSum : t)

  const assigned = tricks.reduce((s, t) => s + (t ?? 0), 0)
  const allFilled = tricks.every(t => t !== null)
  const over = assigned > cardCount
  const sumOk = allFilled && assigned === cardCount

  function pick(n) {
    if (active === null || n > cardCount) return
    const next = entered.map((t, i) => i === active ? n : t)
    setEntered(next)
    // Stop on the last player: their count is filled in automatically
    const left = next.filter(t => t === null).length
    setActive(left > 1 ? nextUnfilled(playerOrder, next, active) : null)
  }
  useDigitKeys(pick)

  // With many players the list scrolls: keep the player being entered, or
  // the one just filled in automatically, in view
  const listRef = useScrollToRow(active ?? autoIdx)

  function handleConfirm() {
    if (!sumOk) return
    onConfirm(tricks)
  }

  const fillPct = Math.min(100, (assigned / cardCount) * 100)
  const tallyNote = over ? ` · ${assigned - cardCount} too many`
    : sumOk ? ' ✓'
    : allFilled ? ` · ${cardCount - assigned} short`
    : ''

  return (
    <>
      <div className="sheet-overlay" onClick={onCancel} />
      <div className="sheet sheet-flex">
        <div className="sheet-handle" />
        <h2 className="sheet-title">Enter Tricks — {cardCount} card{cardCount !== 1 ? 's' : ''}</h2>
        <p className="sheet-subtitle">Total must equal {cardCount} — the last player fills in automatically</p>

        <div className="bid-tally">
          <div className="bid-tally-track">
            <div className={`bid-tally-fill ${over ? 'bid-tally-over' : ''}`} style={{ width: `${fillPct}%` }} />
          </div>
          <div className={`bid-tally-text ${over || (allFilled && !sumOk) ? 'bid-tally-text-over' : ''}`}>
            {assigned} of {cardCount} tricks{tallyNote}
          </div>
        </div>

        <div className="bid-grid-scroll" ref={listRef}>
          <div className="bid-grid">
            {playerOrder.map(pi => {
              const isDealer = pi === dealerIdx
              const t = tricks[pi]
              const made = t !== null && t === bids[pi]
              return (
                <button type="button" key={pi} data-pi={pi}
                  className={`pick-row ${pi === active ? 'pick-row-active' : ''} ${isDealer ? 'pick-row-dealer' : ''}`}
                  onClick={() => setActive(pi)}
                >
                  <span className="bid-player-col">
                    <span className="bid-player">
                      {players[pi]}
                      {isDealer && <span className="dealer-tag">D</span>}
                    </span>
                    <span className="bid-label">bid {bids[pi]}{pi === autoIdx ? ' · filled in automatically' : ''}</span>
                  </span>
                  {t !== null && (
                    <span className={`trick-score ${made ? 'made' : 'missed'}`}>
                      {made ? `+${roundScore(bids[pi], t)}` : roundScore(bids[pi], t)}
                    </span>
                  )}
                  <span className={`pick-value ${t === null ? 'pick-value-empty' : ''} ${pi === autoIdx ? 'pick-value-auto' : ''}`}>
                    {t ?? '–'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="pad-label">
          {active !== null ? <>Tricks for <strong>{players[active]}</strong></> : 'Tap a player to change their tricks'}
        </div>
        <button type="button" className="made-btn" disabled={active === null}
          onClick={() => pick(bids[active])}>
          {active !== null ? `Made bid — ${bids[active]}` : 'Made bid'}
        </button>
        <NumberPad
          max={cardCount}
          value={active !== null ? tricks[active] : null}
          highlight={active !== null ? bids[active] : null}
          inactive={active === null}
          onPick={pick}
        />

        <div className="sheet-actions">
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn-primary" disabled={!sumOk} onClick={handleConfirm}>
            Record Round
          </button>
        </div>
      </div>
    </>
  )
}
