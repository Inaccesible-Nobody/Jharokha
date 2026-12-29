import { expect, it } from 'vitest'
import { winRate } from './play.js'
it('medium beats easy', () => { expect(winRate('noor', 'chhotu', 30)).toBeGreaterThan(0.65) }, 60000)
