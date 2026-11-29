import { atom, read, update } from 'claude-code'
import type { Hook, Register } from 'claude-code'

import type { Cache } from '../types'

type Ctx = Parameters<Hook<'turn.step'>>[0]

const FIVE_MINUTES = 300_000
const ONE_HOUR = 3_600_000
// Refresh this long before the cache would go cold.
const MARGIN_MS = 60_000
// Keep-warm stops after this many refreshes with no prompt from the person.
const MAX_REFRESHES = 6
// Progress bar length in cells, fixed so the bar never changes width.
const BAR_CELLS = 20

const cache = atom({ plugin: 'cache-countdown', key: 'cache' } as const, null as Cache | null)
const now = atom({ plugin: 'cache-countdown', key: 'now' } as const, 0)
const dismissed = atom({ plugin: 'cache-countdown', key: 'dismissed' } as const, false)
const keepWarm = atom({ plugin: 'cache-countdown', key: 'keepWarm' } as const, false)

// The one pending keep-warm request, and how many have gone out since the
// person last sent a prompt.
let warm: { cancel: () => void } | undefined
let refreshes = 0

export const formatLeft = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = String(total % 60).padStart(2, '0')

  return `${minutes}:${seconds}`
}

export const timeLeft = (cache: Cache, now: number): number => cache.at + cache.ttlMs - now

// Share of the cache lifetime still left, from 0 to 1.
export const fraction = (cache: Cache, now: number): number =>
  Math.min(1, Math.max(0, timeLeft(cache, now) / cache.ttlMs))

// Theme keys, so the colors follow the person's light or dark theme.
export const barColor = (share: number): string =>
  share > 0.5 ? 'success' : share > 0.25 ? 'warning' : share > 0.1 ? 'claude' : 'error'

// Desktop draws the bar as a thin rounded SVG pill; the terminal falls back to cells.
const BAR_PX = 160
const BAR_PX_H = 6
// Clock icon, sized to the text line so it matches the countdown's height.
const CLOCK_PX = 14
// SVG cannot read theme tokens, so these are fixed hexes that read on light and dark.
export const barHex = (share: number): string =>
  share > 0.5 ? '#16a34a' : share > 0.25 ? '#eab308' : share > 0.1 ? '#f97316' : '#dc2626'

// Milliseconds from `now` until the keep-warm request should go out.
export const refreshIn = (cache: Cache, now: number, marginMs: number): number =>
  Math.max(0, cache.at + cache.ttlMs - marginMs - now)

export const ttlOf = (usage: { ephemeral_1h_input_tokens?: number; ephemeral_5m_input_tokens?: number }, fallback: number): number =>
  (usage.ephemeral_1h_input_tokens ?? 0) > 0
    ? ONE_HOUR
    : (usage.ephemeral_5m_input_tokens ?? 0) > 0
      ? FIVE_MINUTES
      : fallback

// Arms the one pending keep-warm request for `c`, or none when it is off.
const arm = async ($: Ctx, c: Cache) => {
  warm?.cancel()
  warm = undefined
  if (!(await read($, keepWarm))) return

  const delay = refreshIn(c, await $.clock.now(), MARGIN_MS)
  warm = $.clock.after(delay, () => refresh($))
}

// A side question to the main thread: it shares the cached prefix, so the
// cache is rewritten and the countdown restarts from its send time.
const refresh = async ($: Ctx) => {
  warm = undefined
  if (refreshes >= MAX_REFRESHES) {
    await update($, keepWarm, () => false)
    $.ui.toast('Keep warm stopped: no message for a while')
    return
  }

  refreshes += 1
  const sentAt = await $.clock.now()
  const r = await $.model.fork({ prompt: 'Reply with OK.', effort: 'low' })

  if (!r.isAnswered) {
    await update($, keepWarm, () => false)
    $.ui.toast(`Keep warm stopped: ${r.reason}`)
    return
  }

  const tokens = r.usage.cache_creation_input_tokens + r.usage.cache_read_input_tokens
  if (tokens === 0) return

  // The fork's usage carries no TTL split, so the last known TTL stands.
  const c: Cache = { at: sentAt, ttlMs: (await read($, cache))?.ttlMs ?? FIVE_MINUTES, tokens }
  await update($, cache, () => c)
  await arm($, c)
}

export const register: Register = on => {
  let ticker: { cancel: () => void } | undefined

  on('session.start', ($, e, next) => {
    ticker?.cancel()
    ticker = $.clock.every(1000, async () => {
      if ((await read($, cache)) === null) return
      const t = await $.clock.now()
      await update($, now, () => t)
    })

    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    refreshes = 0
    await update($, dismissed, () => false)

    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const sentAt = await $.clock.now()
    const r = yield* next(e)
    const usage = r.usage

    if (e.agentId === undefined && usage !== null) {
      const tokens = usage.cache_creation_input_tokens + usage.cache_read_input_tokens

      if (tokens > 0) {
        const previous = await read($, cache)
        const c: Cache = {
          at: sentAt,
          ttlMs: ttlOf(usage, previous?.ttlMs ?? FIVE_MINUTES),
          tokens,
        }

        await update($, cache, () => c)
        await arm($, c)
      }
    }

    return r
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const c = await read($, cache)
    if (c === null || (await read($, dismissed))) return next(e)

    const { Box, Button, Text, Svg } = $.ui.resolve(e)
    const t = await read($, now)
    const left = timeLeft(c, t)
    const share = fraction(c, t)
    const color = barColor(share)
    const filled = Math.round(share * BAR_CELLS)
    const isOn = await read($, keepWarm)
    const warmNow = left > 0
    const ttl = c.ttlMs === ONE_HOUR ? '1 hour' : '5 minute'
    const tokensK = `${Math.round(c.tokens / 1000)}k`

    return (
      <Box flexDirection="column" borderStyle="round" borderColor="subtle" paddingX={1}>
        <Box flexDirection="row" gap={1}>
          {Svg
            ? <Svg
                alt="Cache timer"
                width={CLOCK_PX}
                height={CLOCK_PX}
                source={`<svg xmlns="http://www.w3.org/2000/svg" width="${CLOCK_PX}" height="${CLOCK_PX}" viewBox="0 0 24 24" fill="none" stroke="${barHex(share)}" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/></svg>`}
              />
            : <Text color={color}>◷</Text>}
          {warmNow ? <Text color={color}>Cache warm</Text> : null}
          {warmNow
            ? <Box width={6}><Text bold color={color}>{formatLeft(left)}</Text></Box>
            : <Text bold color={color}>Cache cold</Text>}
          {Svg
            ? <Svg
                alt={`${Math.round(share * 100)}% of the cache left`}
                width={BAR_PX}
                height={BAR_PX_H}
                source={`<svg xmlns="http://www.w3.org/2000/svg" width="${BAR_PX}" height="${BAR_PX_H}"><rect width="${share * BAR_PX}" height="${BAR_PX_H}" rx="${BAR_PX_H / 2}" fill="${barHex(share)}"/></svg>`}
              />
            : <Box width={BAR_CELLS} height={1}>
                <Box width={`${Math.round(share * 100)}%`} height={1} backgroundColor={color} />
              </Box>}
          <Box flexGrow={1} />
          <Box flexDirection="row" gap={1} marginLeft={2}>
            {warmNow ? <Button key="warm" plain variant="secondary" label={isOn ? 'Stop keeping warm' : 'Keep warm'} onPress={async () => {
              const turnOn = !(await read($, keepWarm))
              await update($, keepWarm, () => turnOn)
              refreshes = 0

              if (turnOn) {
                const current = await read($, cache)
                if (current !== null) await arm($, current)
              } else {
                warm?.cancel()
                warm = undefined
              }
            }} /> : null}
            <Button key="hide" plain variant="secondary" label="Hide" onPress={() => update($, dismissed, () => true)} />
          </Box>
        </Box>
        {warmNow ? <Text color="subtle">{`${ttl} cache. Reply now: ${tokensK} tokens cost 5 to 10% as much.`}</Text> : null}
        {warmNow && isOn ? <Text color="suggestion">{`Keeping warm · ${refreshes === 0 ? 'first' : 'next'} ping in ${formatLeft(refreshIn(c, t, MARGIN_MS))}`}</Text> : null}
      </Box>
    )
  })
}
