import { beforeEach, describe, expect, it } from 'vitest'
import { handle, memoryStore, TURN_MS, type Store } from '../server/rooms.js'
import { legalMoves } from '../src/game/engine.js'

let store: Store
beforeEach(() => { store = memoryStore() })
const open = async () => {
  const a = await handle({ action: 'create', name: 'Asha' }, store, 0)
  const code = a.room.code
  const b = await handle({ action: 'join', code: code.toLowerCase(), name: 'Dev' }, store, 0)
  return { code, a: a.token!, b: b.token! }
}

describe('rooms', () => {
  it('seats players, hides secrets and lets only the host start', async () => {
    const { code, a, b } = await open()
    await expect(handle({ action: 'start', code, token: b }, store)).rejects.toThrow('host')
    const { room } = await handle({ action: 'start', code, token: a }, store, 0)
    expect(room.seats.map((s) => s.name)).toEqual(['Asha', 'Dev'])
    expect(room.game!.seed).toBe(0)
    expect(new Set(room.game!.bag)).toEqual(new Set([0]))
    expect(JSON.stringify(room)).not.toMatch(/key/)
  })
  it('rejects strangers, bad codes, late joiners and empty names', async () => {
    const { code, a } = await open()
    await expect(handle({ action: 'get', code, token: 'nope' }, store)).rejects.toThrow('not seated')
    await expect(handle({ action: 'get', code: '!!', token: a }, store)).rejects.toThrow('5 letters')
    await expect(handle({ action: 'join', code, name: '  ' }, store)).rejects.toThrow('name')
    await handle({ action: 'start', code, token: a }, store)
    await expect(handle({ action: 'join', code, name: 'Late' }, store)).rejects.toThrow('already started')
  })
  it('only accepts legal moves from the player whose turn it is', async () => {
    const { code, a, b } = await open()
    const { room } = await handle({ action: 'start', code, token: a }, store, 0)
    const [now, other] = room.game!.turn === 0 ? [a, b] : [b, a]
    const move = legalMoves(room.game!)[0]
    await expect(handle({ action: 'move', code, token: other, ...move }, store, 0)).rejects.toThrow('turn')
    await expect(handle({ action: 'move', code, token: now, src: 99, color: 0, row: 0 }, store, 0)).rejects.toThrow('not allowed')
    const next = await handle({ action: 'move', code, token: now, ...move }, store, 0)
    expect(next.room.game!.turn).not.toBe(room.game!.turn)
  })
  it('steps in for an absent player only after the clock runs out', async () => {
    const { code, a } = await open()
    const { room } = await handle({ action: 'start', code, token: a }, store, 0)
    const tick = { action: 'tick', code, token: a, version: room.version }
    expect((await handle(tick, store, TURN_MS - 1)).room.version).toBe(room.version)
    expect((await handle(tick, store, TURN_MS)).room.version).toBe(room.version + 1)
    // A second player's duplicate tick does nothing.
    expect((await handle(tick, store, TURN_MS)).room.version).toBe(room.version + 1)
  })
  it('refuses a save when someone else saved first', async () => {
    const { code, a } = await open()
    const stale = (await store.get(code))!
    const racing: Store = { ...store, get: async () => stale }
    await handle({ action: 'addBot', code, token: a, botId: 'tara' }, racing)
    await expect(handle({ action: 'addBot', code, token: a, botId: 'veer' }, racing)).rejects.toThrow('changed')
  })
  it('plays a leaver on as a bot through to the end', async () => {
    const { code, a, b } = await open()
    let { room } = await handle({ action: 'start', code, token: a }, store, 0)
    room = (await handle({ action: 'leave', code, token: b }, store, 0)).room
    let now = 0
    for (let i = 0; room.game!.phase !== 'over'; i++) {
      if (i > 2000) throw new Error('stuck')
      now += TURN_MS * 2
      room = (await handle({ action: 'tick', code, token: a, version: room.version }, store, now)).room
    }
    expect(room.wait).toBeNull()
    const again = await handle({ action: 'start', code, token: a }, store, now)
    expect(again.room.game!.round).toBe(1)
  })
})
