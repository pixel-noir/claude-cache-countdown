# Handoff: cache-countdown, match the target bar

## Goal
Make the AbovePrompt band of the `cache-countdown` mod look identical to the target screenshot: `reference/cache-warm-target.png`. Same copy in English, same colors, same progress bar style and size, same icon. Open the screenshot first and treat it as the spec.

## Target (from the screenshot)
- Card: rounded border, light gray background, padding inside.
- Row 1, left to right: clock icon (green), "Cache warm" and the time (bold, green), a thin full-width progress bar, then the buttons "Stop keeping warm" and "Hide" as gray pill buttons.
- Progress bar: thin (1 row), rounded ends if the surface allows, green track fill with a gray unfilled track. Color steps: green above 50%, yellow above 25%, orange above 10%, red below.
- Row 2 (dim): "1 hour cache, as Anthropic's last reply set it. Reply now and 214k tokens cost 5 to 10% as much."
- Row 3 (blue): "Keeping warm · first ping in 59:01".
- Row 4 (dim, smaller): "Each ping reads the chat from cache for a small part of the price (5 to 10%). Letting it go cold means writing it all again."

## Rules from the owner
- Everything in English. No "off" label anywhere.
- Keep warm has one state with the button "Stop keeping warm" when on. When off, the button reads "Keep warm" and rows 2 to 4 hide, or the owner wants only "Stop keeping warm". Confirm with the owner if unclear.
- Copy must match the screenshot exactly; dynamic parts are the time, "1 hour" or "5 minute", the token count, and "first" or "next" for the ping.

## Files
- `hooks/register.tsx`: the whole `ui.render` band (`AbovePrompt`), the atoms, keep-warm logic. The band is at the bottom of `register`.
- `hooks/register.test.ts`: unit tests for `formatLeft`, `cacheLabel`, `fraction`, `barColor`, `refreshIn`, `ttlOf`. Colors are hex: `#16a34a`, `#eab308`, `#f97316`, `#dc2626`.
- `types/index.d.ts`: `Cache = { at, ttlMs, tokens }`. Keep it in sync with the state shape.
- `.claude-plugin/plugin.json`: version 0.2.0.

## Engine facts that limit the match
- Box props available (from `.claude-plugin/types/claude-code/index.d.ts`): `borderStyle`, `borderColor`, `backgroundColor`, `width` and `height` as number or string (percent works), `flexGrow`, `flexDirection`, `gap`, `padding*`, `margin*`.
- Text: `color`, `bold`, `dimColor`, `backgroundColor`, `italic`, `underline`.
- Button: `label`, `onPress`, `variant`, `dimColor`, `plain`. The pill look is up to the surface; it may not be exact.
- Icon: `◷` is a glyph approximation. A real clock icon may need a different element or an image asset, if the surface allows it.
- The terminal cannot draw rounded corners or sub-cell bar thickness exactly. Check the target surface (`$.ui.resolve(e).surface`) before tuning pixels.

## Verify
1. `claude plugin validate <mod folder>`: no errors (warnings for README, LICENSE and icon are expected).
2. `claude plugin test <mod folder>`: 5 pass.
3. Open the app with the mod loaded, screenshot the band, compare with `reference/cache-warm-target.png`, and fix gaps.
4. Type-check: the scratch `tsc` is not on PATH. Find or install TypeScript before trusting the types.

## Not verified yet
- Live rendering in the app.
- Whether `$.model.fork` refreshes the main thread's cache. If it does not, keep warm only spends tokens.
- Type-check (`tsc`).
- The validator's `prompt.submit` note: the hook has no `.catch`.

## Open questions for the owner
- Show rows 2 to 4 when keep warm is off, or only when it is on?
- Keep the "5 to 10%" figures hardcoded, as in the screenshot?
