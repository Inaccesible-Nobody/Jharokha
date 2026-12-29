import { expect, test } from 'vitest'
import { projectUrl } from '../src/net/address'
import { explain } from '../server/supabase'

test('accepts every form of the Supabase address', () => {
  for (const s of ['https://abc.supabase.co', 'https://abc.supabase.co/', ' https://abc.supabase.co/rest/v1/ ', 'abc.supabase.co'])
    expect(projectUrl(s)).toBe('https://abc.supabase.co')
})
test('names the setting behind a setup mistake', () => {
  expect(explain({ code: 'PGRST205', message: '' }).message).toContain('schema.sql')
  expect(explain({ code: '42501', message: '' }).message).toContain('SUPABASE_SECRET_KEY')
  expect(explain({ message: 'Invalid API key' }).message).toContain('SUPABASE_SECRET_KEY')
  expect(explain({ code: '57014', message: 'timeout' }).message).toBe('timeout')
})
