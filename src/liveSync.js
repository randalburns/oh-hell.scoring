import { db } from './firebase'
import { ref, set, onValue, push } from 'firebase/database'

// Firebase drops null values, so restore them on read
function normalize(data) {
  const players = Array.isArray(data.players)
    ? data.players
    : Object.values(data.players ?? {})
  const rounds = (Array.isArray(data.rounds) ? data.rounds : Object.values(data.rounds ?? {}))
    .map(r => ({ ...r, bids: r.bids ?? null, tricks: r.tricks ?? null }))
  return { ...data, players, rounds }
}

// The id is generated locally, so it is available before the write completes
export function createLiveSession(state) {
  const newRef = push(ref(db, 'games'))
  set(newRef, state).catch(err => console.error('Live share write failed', err))
  return newRef.key
}

export function updateLiveSession(gameId, state) {
  set(ref(db, `games/${gameId}`), state).catch(err => console.error('Live share write failed', err))
}

// Calls back with the game state, or null if the game is missing or unreadable.
// Returns an unsubscribe function
export function subscribeLiveSession(gameId, callback) {
  return onValue(
    ref(db, `games/${gameId}`),
    snapshot => {
      const data = snapshot.val()
      callback(data ? normalize(data) : null)
    },
    () => callback(null)
  )
}
