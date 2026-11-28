import { expect, test } from 'claude-code/testing'

import { barColor, formatLeft, fraction, refreshIn, timeLeft, ttlOf } from './register'

test('formatLeft shows minutes and zero-padded seconds', () => {
  expect(formatLeft(299_000)).toBe('4:59')
  expect(formatLeft(65_000)).toBe('1:05')
  expect(formatLeft(-5)).toBe('0:00')
})

test('timeLeft counts down to zero at expiry', () => {
  const cache = { at: 1_000, ttlMs: 300_000, tokens: 0 }

  expect(timeLeft(cache, 31_000)).toBe(270_000)
  expect(timeLeft(cache, 301_000)).toBe(0)
})

test('fraction and barColor step down green, yellow, orange, red', () => {
  const cache = { at: 0, ttlMs: 100_000, tokens: 0 }

  expect(fraction(cache, 0)).toBe(1)
  expect(fraction(cache, 200_000)).toBe(0)
  expect(barColor(0.9)).toBe('success')
  expect(barColor(0.4)).toBe('warning')
  expect(barColor(0.2)).toBe('claude')
  expect(barColor(0.05)).toBe('error')
})

test('refreshIn fires a margin before expiry, never negative', () => {
  const cache = { at: 1_000, ttlMs: 300_000, tokens: 0 }

  expect(refreshIn(cache, 1_000, 60_000)).toBe(240_000)
  expect(refreshIn(cache, 400_000, 60_000)).toBe(0)
})

test('ttlOf prefers the 1h bucket, then 5m, then the fallback', () => {
  expect(ttlOf({ ephemeral_1h_input_tokens: 10 }, 300_000)).toBe(3_600_000)
  expect(ttlOf({ ephemeral_5m_input_tokens: 10 }, 3_600_000)).toBe(300_000)
  expect(ttlOf({}, 3_600_000)).toBe(3_600_000)
})
