import { useState } from 'react'
import NumberPad from './NumberPad'
import { roundScore, formatScore } from '../gameLogic'
import { useDigitKeys } from '../useDigitKeys'

// Corrects a round that already has bids. Tap a number to select it, then
// pick its new value on the pad. Tricks are only shown once the round has
// been played; until then they are entered through the trick sheet.
export default function RoundEdit({ round, players, playerOrder, dealerIdx, onSave, onCancel }) {
  const cardCount = round.cardCount
  const hasTricks = round.tricks !== null
  const [bids, setBids] = useState(round.bids)
  const [tricks, setTricks] = useState(round.tricks)
  // The number the pad applies to: { pi, field: 'bid' | 'tricks' }
  const [active, setActive] = useState(null)

  const bidSum = bids.reduce((s, b) => s + b, 0)
  const trickSum = hasTricks ? tricks.reduce((s, t) => s + t, 0) : 0
  // Same rule as bidding: total bids may not equal the cards dealt. Only
  // checked when a bid was changed, so older rounds can still be saved.
  const bidsChanged = bids.some((b, i) => b !== round.bids[i])
  const bidsBlocked = bidsChanged && bidSum === cardCount
  const tricksOk = !hasTricks || trickSum === cardCount
  const canSave = !bidsBlocked && tricksOk

  const isActive = (pi, field) => active?.pi === pi && active.field === field
  const activeValue = active && (active.field === 'bid' ? bids : tricks)[active.pi]

  function pick(n) {
    if (!active || n > cardCount) return
    const update = active.field === 'bid' ? setBids : setTricks
    update(prev => prev.map((v, i) => i === active.pi ? n : v))
  }
  useDigitKeys(pick)

  function handleSave() {
    if (canSave) onSave(bids, tricks)
  }

  return (
    <>
      <div className="sheet-overlay" onClick={onCancel} />
      <div className="sheet sheet-flex">
        <div className="sheet-handle" />
        <h2 className="sheet-title">Edit Round — {cardCount} card{cardCount !== 1 ? 's' : ''}</h2>
        <p className="sheet-subtitle">Tap a number, then pick its new value</p>

        <div className="bid-grid-scroll">
          <div className="bid-grid">
            <div className={`edit-row edit-head ${hasTricks ? '' : 'edit-row-bids'}`}>
              <span>Player</span><span>Bid</span>
              {hasTricks && <><span>Tricks</span><span>Score</span></>}
            </div>
            {playerOrder.map(pi => {
              const isDealer = pi === dealerIdx
              const made = hasTricks && tricks[pi] === bids[pi]
              const score = hasTricks ? roundScore(bids[pi], tricks[pi]) : null
              return (
                <div key={pi} className={`edit-row ${hasTricks ? '' : 'edit-row-bids'} ${isDealer ? 'edit-row-dealer' : ''}`}>
                  <span className="bid-player">
                    {players[pi]}
                    {isDealer && <span className="dealer-tag">D</span>}
                  </span>
                  <button type="button"
                    className={`edit-cell ${isActive(pi, 'bid') ? 'edit-cell-active' : ''}`}
                    aria-label={`${players[pi]} bid ${bids[pi]}`}
                    onClick={() => setActive({ pi, field: 'bid' })}
                  >{bids[pi]}</button>
                  {hasTricks && (
                    <>
                      <button type="button"
                        className={`edit-cell ${isActive(pi, 'tricks') ? 'edit-cell-active' : ''}`}
                        aria-label={`${players[pi]} tricks ${tricks[pi]}`}
                        onClick={() => setActive({ pi, field: 'tricks' })}
                      >{tricks[pi]}</button>
                      <span className={`trick-score ${made ? 'made' : 'missed'}`}>{formatScore(score)}</span>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {bidsBlocked && (
          <div className="bid-summary bid-summary-error">Bids can't add up to {cardCount} — the dealer may not make them even</div>
        )}
        {!tricksOk && (
          <div className="bid-summary bid-summary-error">Tricks must add up to {cardCount} (now {trickSum})</div>
        )}

        <div className="pad-label">
          {active
            ? <>{active.field === 'bid' ? 'Bid' : 'Tricks'} for <strong>{players[active.pi]}</strong></>
            : 'Tap a number above to change it'}
        </div>
        <NumberPad
          max={cardCount}
          value={active ? activeValue : null}
          highlight={active?.field === 'tricks' ? bids[active.pi] : null}
          inactive={!active}
          onPick={pick}
        />

        <div className="sheet-actions">
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn-primary" disabled={!canSave} onClick={handleSave}>Save</button>
        </div>
      </div>
    </>
  )
}
