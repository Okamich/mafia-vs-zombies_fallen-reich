export const route = Object.freeze([
  "start",
  "alley",
  "bar",
  "drive-indy",
  "indy",
  "drive-ohio",
  "ohio",
  "drive-pittsburgh",
  "rescue",
  "apartments",
  "departure",
  "newark",
  "arrival",
  "chrysler",
  "boss",
  "port",
  "escape"
])

// Each entry is a unique token. Late callbacks from a discarded scene are ignored.
export function createCampaign(startId = 'start') {
  let index = route.indexOf(startId)
  if(index < 0) throw new RangeError('Unknown campaign scene')
  const enter = () => Object.freeze({ id: route[index] })
  let current = enter()
  return Object.freeze({
    get current() { return current },
    complete(entry) {
      if (!current || entry !== current) return false
      index++
      current = index < route.length ? enter() : null
      return true
    },
    retry(entry) {
      if (!current || entry !== current) return false
      current = enter()
      return true
    }
  })
}
