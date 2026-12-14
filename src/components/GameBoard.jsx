import { useEffect, useRef, useState } from 'react'
import BidEntry from './BidEntry'
import TrickEntry from './TrickEntry'
import RoundEdit from './RoundEdit'
import { cumulativeTotals, leaders, dealerForRound, bidOrder } from '../gameLogic'

export default function GameBoard({ players, sessionName, rounds, currentRoundIdx, onSubmitBids, onSubmitTricks, onEditRound, onExit, onShare, onRenamePlayer, onRenameGame, readOnly = false }) {
  const [showBids, setShowBids] = useState(false)
  const [showTricks, setShowTricks] = useState(false)
  const [editingIdx, setEditingIdx] = useState(null)
  const [copied, setCopied] = useState(false)
  const [editingNameIdx, setEditingNameIdx] = useState(null)
  const [editingNameVal, setEditingNameVal] = useState('')
  const [editingGameName, setEditingGameName] = useState(false)
  const [editingGameVal, setEditingGameVal] = useState('')

  function startEditName(i) {
    setEditingNameIdx(i)
    setEditingNameVal(players[i])
  }

  function commitName() {
    const trimmed = editingNameVal.trim()
    if (trimmed && trimmed !== players[editingNameIdx]) onRenamePlayer(editingNameIdx, trimmed)
    setEditingNameIdx(null)
    setEditingNameVal('')
  }

  function startEditGame() {
    setEditingGameVal(sessionName)
    setEditingGameName(true)
  }

  function commitGame() {
    const trimmed = editingGameVal.trim()
    if (trimmed && trimmed !== sessionName) onRenameGame(trimmed)
    setEditingGameName(false)
    setEditingGameVal('')
  }

  async function handleShare() {
    if (await onShare() !== 'copied') return
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const done = currentRoundIdx >= rounds.length
  const currentRound = !done ? rounds[currentRoundIdx] : null
  const bidsLocked = currentRound?.bids !== null
  const currentDealer = !done ? dealerForRound(currentRoundIdx, players.length) : null
  const currentBidOrder = !done ? bidOrder(currentRoundIdx, players.length) : null
  const totals = cumulativeTotals(rounds, players.length)
  const winners = leaders(totals)
  const topScore = totals[winners[0]]
  // Whoever is ahead is marked during play too, once anyone has scored
  const ahead = done || topScore > 0 ? winners : []

  // Long games scroll: keep the round being played in view
  const sheetRef = useRef(null)
  useEffect(() => {
    sheetRef.current?.querySelector('.round-current')?.scrollIntoView({ block: 'nearest' })
  }, [currentRoundIdx])

  function handleBidConfirm(bids) {
    setShowBids(false)
    onSubmitBids(bids)
  }

  function handleTrickConfirm(tricks) {
    setShowTricks(false)
    onSubmitTricks(tricks)
  }

  function handleEditSave(bids, tricks) {
    setEditingIdx(null)
    onEditRound(editingIdx, bids, tricks)
  }

  const shortNames = players.map(p => p.slice(0, 9))

  return (
    <div className="board">
      <header className="board-header">
        <button className="btn-ghost btn-exit" onClick={onExit}>← Exit</button>
        {!readOnly && editingGameName ? (
          <input
            className="game-name-input"
            value={editingGameVal}
            onChange={e => setEditingGameVal(e.target.value)}
            onBlur={commitGame}
            onKeyDown={e => {
              if (e.key === 'Enter') commitGame()
              if (e.key === 'Escape') { setEditingGameName(false); setEditingGameVal('') }
            }}
            autoFocus
          />
        ) : (
          <span
            className={`board-title ${!readOnly ? 'board-title-editable' : ''}`}
            onClick={() => !readOnly && startEditGame()}
          >
            {sessionName}
            {!readOnly && <span className="edit-mark" aria-hidden="true">✎</span>}
            {readOnly && <span className="view-badge">view only</span>}
          </span>
        )}
        <div className="header-right">
          {!readOnly && (
            <button className="btn-ghost btn-share" onClick={handleShare}>
              {copied ? '✓' : '↗'} {copied ? 'Copied' : 'Share'}
            </button>
          )}
          <span className="hand-counter">{done ? 'Done' : `Rd ${currentRoundIdx + 1}/${rounds.length}`}</span>
        </div>
      </header>

      {done && (
        <div className="final-banner">
          <div className="final-title">🎉 Game Over!</div>
          <div className="final-winner">
            {winners.length === 1
              ? `${players[winners[0]]} wins with ${topScore} pts`
              : `${winners.map(i => players[i]).join(' & ')} tie with ${topScore} pts`}
          </div>
        </div>
      )}

      {/* Scoresheet: scrolls both ways; names, totals and the round columns stay pinned */}
      <div className="scoresheet-wrap" ref={sheetRef}>
        <table className="scoresheet">
          <thead>
            <tr>
              <th className="col-round" rowSpan={2}>Rd</th>
              <th className="col-cards" rowSpan={2} aria-label="Cards">♠</th>
              {players.map((p, i) => (
                <th key={i} className={`col-player ${ahead.includes(i) ? 'col-player-ahead' : ''} ${!readOnly ? 'col-player-editable' : ''}`}
                  colSpan={2} onClick={() => !readOnly && startEditName(i)}>
                  <span className="player-name">
                  {!readOnly && editingNameIdx === i ? (
                    <input
                      className="name-header-input"
                      value={editingNameVal}
                      onChange={e => setEditingNameVal(e.target.value)}
                      onBlur={commitName}
                      onClick={e => e.stopPropagation()}
                      onKeyDown={e => {
                        if (e.key === 'Enter') commitName()
                        if (e.key === 'Escape') { setEditingNameIdx(null); setEditingNameVal('') }
                      }}
                      autoFocus
                    />
                  ) : (
                    <>
                      {shortNames[i]}
                      {i === currentDealer && <span className="dealer-tag" title="Dealer">D</span>}
                    </>
                  )}
                  </span>
                  <span className="player-total">{totals[i]}</span>
                </th>
              ))}
            </tr>
            <tr>
              {players.flatMap((_, i) => [
                <th key={`b${i}`} className="col-sub">Bid</th>,
                <th key={`s${i}`} className="col-sub">Pts</th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {rounds.map((r, ri) => {
              const scored = r.tricks !== null
              const isCurrent = ri === currentRoundIdx
              const cumByPlayer = scored ? cumulativeTotals(rounds.slice(0, ri + 1), players.length) : null
              const rowDealer = dealerForRound(ri, players.length)
              return (
                <tr
                  key={ri}
                  className={`round-row ${r.bids && !readOnly ? 'round-tappable' : ''} ${scored ? 'round-past' : ''} ${isCurrent ? 'round-current' : ''}`}
                  onClick={() => r.bids && !readOnly && setEditingIdx(ri)}
                >
                  <td className="col-round">{ri + 1}</td>
                  <td className="col-cards">{r.cardCount}</td>
                  {players.map((_, pi) => {
                    // Only the round being played marks its dealer
                    const isDealer = isCurrent && pi === rowDealer
                    const hasBid = r.bids !== null
                    if (!scored) return [
                      <td key={`b${pi}`} className={`col-sub score-cell ${hasBid ? '' : 'score-empty'} ${isDealer ? 'col-dealer-player' : ''}`}>
                        {hasBid ? r.bids[pi] : '–'}
                      </td>,
                      <td key={`s${pi}`} className="col-sub score-cell score-empty">–</td>,
                    ]
                    const bid = r.bids[pi]
                    const trick = r.tricks[pi]
                    const made = trick === bid
                    return [
                      <td key={`b${pi}`} className={`col-sub score-cell ${made ? 'made' : 'missed'}`}
                        aria-label={made ? `bid ${bid}, made` : `bid ${bid}, took ${trick}`}>
                        {bid}{!made && <span className="took">/{trick}</span>}
                      </td>,
                      <td key={`s${pi}`} className="col-sub score-cell score-cum">{cumByPlayer[pi]}</td>,
                    ]
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="board-hint">
          <span className="took-key">2/1</span> = bid 2, took 1
          {!readOnly && <> · Tap a round to correct it, or a name to rename it</>}
        </p>
      </div>

      {!done && !readOnly && (
        <div className="bottom-bar">
          <div className="dealer-badge">Dealer: {players[currentDealer]}</div>
          {!bidsLocked ? (
            <button className="btn-primary btn-add-hand" onClick={() => setShowBids(true)}>
              Enter Bids · {currentRound.cardCount} card{currentRound.cardCount !== 1 ? 's' : ''}
            </button>
          ) : (
            <button className="btn-primary btn-add-hand" onClick={() => setShowTricks(true)}>
              Enter Tricks · {currentRound.cardCount} card{currentRound.cardCount !== 1 ? 's' : ''}
            </button>
          )}
        </div>
      )}

      {showBids && (
        <BidEntry
          players={players}
          playerOrder={currentBidOrder}
          dealerIdx={currentDealer}
          cardCount={currentRound.cardCount}
          onConfirm={handleBidConfirm}
          onCancel={() => setShowBids(false)}
        />
      )}

      {showTricks && (
        <TrickEntry
          players={players}
          playerOrder={currentBidOrder}
          dealerIdx={currentDealer}
          cardCount={currentRound.cardCount}
          bids={currentRound.bids}
          onConfirm={handleTrickConfirm}
          onCancel={() => setShowTricks(false)}
        />
      )}

      {editingIdx !== null && !readOnly && (
        <RoundEdit
          round={rounds[editingIdx]}
          players={players}
          dealerIdx={dealerForRound(editingIdx, players.length)}
          playerOrder={bidOrder(editingIdx, players.length)}
          onSave={handleEditSave}
          onCancel={() => setEditingIdx(null)}
        />
      )}
    </div>
  )
}
