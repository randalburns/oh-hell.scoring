// Dealer for round ri: round 0 → last player, then rotates forward
export function dealerForRound(ri, numPlayers) {
  return (ri + numPlayers - 1) % numPlayers
}

// Player order for bids/tricks: player after dealer first, dealer last
export function bidOrder(ri, numPlayers) {
  const dealer = dealerForRound(ri, numPlayers)
  return Array.from({ length: numPlayers }, (_, i) => (dealer + 1 + i) % numPlayers)
}

// Build round card-count sequence: N → 1 → N  (valley) or N → 1 (down only)
export function buildRounds(maxCards, downOnly = false) {
  const seq = []
  for (let c = maxCards; c >= 1; c--) seq.push(c)
  if (!downOnly) for (let c = 2; c <= maxCards; c++) seq.push(c)
  return seq.map(cardCount => ({ cardCount, bids: null, tricks: null }))
}

// Score a single player for a round
// bids/tricks are arrays indexed by player
export function roundScore(bid, actual) {
  if (bid === null || actual === null) return null
  return actual === bid ? 10 + actual : actual
}

// A round score as shown in the sheets: "+12", or "0" when nothing was scored
export function formatScore(score) {
  return score > 0 ? `+${score}` : '0'
}

// Cumulative totals per player across all scored rounds
export function cumulativeTotals(rounds, numPlayers) {
  const totals = Array(numPlayers).fill(0)
  for (const r of rounds) {
    if (!r.tricks) continue
    for (let p = 0; p < numPlayers; p++) {
      const s = roundScore(r.bids[p], r.tricks[p])
      if (s !== null) totals[p] += s
    }
  }
  return totals
}

// Indices of every player sharing the top score
export function leaders(totals) {
  const max = Math.max(...totals)
  return totals.flatMap((t, i) => t === max ? [i] : [])
}

// Next player in `order` after `current` whose entry in `values` is still
// empty (wrapping around), or null when everyone has a value
export function nextUnfilled(order, values, current) {
  const start = order.indexOf(current)
  for (let step = 1; step <= order.length; step++) {
    const pi = order[(start + step) % order.length]
    if (values[pi] === null) return pi
  }
  return null
}
