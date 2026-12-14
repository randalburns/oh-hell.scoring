import { useState, Fragment } from 'react'
import NumberPad from './NumberPad'
import { nextUnfilled } from '../gameLogic'
import { useDigitKeys } from '../useDigitKeys'
import { useScrollToRow } from '../useScrollToRow'

export default function BidEntry({ players, playerOrder, dealerIdx, cardCount, onConfirm, onCancel }) {
  const [bids, setBids] = useState(() => Array(players.length).fill(null))
  // The player the number pad currently applies to; advances after each pick
  const [active, setActive] = useState(playerOrder[0])

  const allFilled = bids.every(b => b !== null)
  const bidSum = bids.reduce((s, b) => s + (b ?? 0), 0)
  const remaining = cardCount - bidSum
  const over = bidSum > cardCount

  // Dealer may not bid the number that makes total bids equal the cards dealt
  const nonDealerOrder = playerOrder.slice(0, -1)
  const nonDealerAllFilled = nonDealerOrder.every(pi => bids[pi] !== null)
  const nonDealerSum = nonDealerOrder.reduce((s, pi) => s + (bids[pi] ?? 0), 0)
  const forbidden = cardCount - nonDealerSum
  const hasForbidden = nonDealerAllFilled && forbidden >= 0
  const dealerBlocked = hasForbidden && bids[dealerIdx] === forbidden
  const padDisabled = active === dealerIdx && hasForbidden ? [forbidden] : []

  function pick(n) {
    if (active === null || n > cardCount || padDisabled.includes(n)) return
    const next = bids.map((b, i) => i === active ? n : b)
    setBids(next)
    setActive(nextUnfilled(playerOrder, next, active))
  }
  useDigitKeys(pick)

  const listRef = useScrollToRow(active)

  function handleConfirm() {
    if (!allFilled || dealerBlocked) return
    onConfirm(bids)
  }

  const fillPct = Math.min(100, (bidSum / cardCount) * 100)
  // While bidding: how many tricks are still unclaimed. Once everyone has
  // bid: whether the table as a whole is over or under.
  const tallyText = !allFilled
    ? `${bidSum} bid · ${over ? `${bidSum - cardCount} over` : `${remaining} remaining`}`
    : over ? `Over by ${bidSum - cardCount}`
    : remaining > 0 ? `Under by ${remaining}`
    : `Even — dealer can't bid ${forbidden}`

  return (
    <>
      <div className="sheet-overlay" onClick={onCancel} />
      <div className="sheet sheet-flex">
        <div className="sheet-handle" />
        <h2 className="sheet-title">Round Bids — {cardCount} card{cardCount !== 1 ? 's' : ''}</h2>
        <p className="sheet-subtitle">Dealer: <strong>{players[dealerIdx]}</strong> (bids last)</p>

        <div className="bid-tally">
          <div className="bid-tally-track">
            <div className={`bid-tally-fill ${over ? 'bid-tally-over' : ''}`} style={{ width: `${fillPct}%` }} />
          </div>
          <div className={`bid-tally-text ${allFilled ? 'bid-tally-text-final' : ''} ${over || dealerBlocked ? 'bid-tally-text-over' : ''}`}>
            {tallyText}
          </div>
        </div>

        <div className="bid-grid-scroll" ref={listRef}>
          <div className="bid-grid">
            {playerOrder.map(pi => {
              const isDealer = pi === dealerIdx
              const isForbidden = isDealer && dealerBlocked
              return (
                <Fragment key={pi}>
                  {isDealer && nonDealerAllFilled && (
                    <div className="dealer-bid-hint">
                      {nonDealerSum} trick{nonDealerSum !== 1 ? 's' : ''} bid
                      {hasForbidden ? ` — no ${forbidden}` : ' — any bid OK'}
                    </div>
                  )}
                  <button type="button" data-pi={pi}
                    className={`pick-row ${pi === active ? 'pick-row-active' : ''} ${isDealer ? 'pick-row-dealer' : ''}`}
                    onClick={() => setActive(pi)}
                  >
                    <span className="bid-player">
                      {players[pi]}
                      {isDealer && <span className="dealer-tag">D</span>}
                    </span>
                    {isForbidden && <span className="bid-error-msg">No {forbidden}!</span>}
                    <span className={`pick-value ${bids[pi] === null ? 'pick-value-empty' : ''} ${isForbidden ? 'pick-value-error' : ''}`}>
                      {bids[pi] ?? '–'}
                    </span>
                  </button>
                </Fragment>
              )
            })}
          </div>
        </div>

        <div className="pad-label">
          {active !== null ? <>Bid for <strong>{players[active]}</strong></> : 'Tap a player to change their bid'}
        </div>
        <NumberPad
          max={cardCount}
          value={active !== null ? bids[active] : null}
          disabled={padDisabled}
          inactive={active === null}
          onPick={pick}
        />

        <div className="sheet-actions">
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn-primary" disabled={!allFilled || dealerBlocked} onClick={handleConfirm}>
            Lock Bids
          </button>
        </div>
      </div>
    </>
  )
}
