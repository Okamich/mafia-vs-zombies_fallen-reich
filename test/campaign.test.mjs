import test from 'node:test'
import assert from 'node:assert/strict'
import { createCampaign } from '../src/campaign.mjs'

test('campaign follows the documented itinerary and ends once', () => {
  const game = createCampaign()
  for (const id of 'start alley bar drive-indy indy drive-ohio ohio drive-pittsburgh rescue apartments departure newark arrival chrysler boss port escape'.split(' ')) {
    const entry = game.current
    assert.equal(entry.id, id)
    assert.equal(game.complete(entry), true)
    assert.equal(game.complete(entry), false)
  }
  assert.equal(game.current, null)
  assert.equal(game.complete(null), false)
  assert.equal(game.retry(null), false)
})

test('retry discards pending callbacks and preserves the scene', () => {
  const game = createCampaign()
  game.complete(game.current)
  const old = game.current
  assert.ok(game.retry(old))
  assert.equal(game.current.id, 'alley')
  assert.equal(game.complete(old), false)
  assert.equal(game.retry(old), false)
  assert.ok(game.complete(game.current))
  assert.equal(game.current.id, 'bar')
})

test('new campaigns have independent state', () => {
  const a = createCampaign(), b = createCampaign()
  assert.equal(a.complete(b.current), false)
  a.complete(a.current)
  assert.equal(b.current.id, 'start')
})
