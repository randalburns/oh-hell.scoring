// Decodes the state embedded in legacy ?view= share links
export function decodeGameState(encoded) {
  try {
    return JSON.parse(decodeURIComponent(atob(encoded)))
  } catch {
    return null
  }
}
