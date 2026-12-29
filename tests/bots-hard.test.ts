import { expect, it } from 'vitest'
import { winRate } from './play.js'
it('hard beats medium', () => { expect(winRate('kesar', 'noor', 24)).toBeGreaterThan(0.55) }, 60000)
