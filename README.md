# cache-countdown

A Claude Code mod that shows a band above the prompt with the time left before the session's prompt cache goes cold.

## What the band shows

- **Cache warm** and a countdown, colored by how much time is left: green, then yellow, orange, and red as it runs out.
- A thin progress bar for the same time left.
- The token count of the cached chat, so you can see what a cold cache would cost you to write again.
- **Hide** to collapse the band.
- **Keep warm**, an optional mode that sends small background pings before the cache expires (see the warning below).

## Install

```bash
/plugin marketplace add pixel-noir/claude-cache-countdown
/plugin install cache-countdown@pixel-noir
```

Then restart Claude Code or start a new session so the mod loads.

## Usage

- **Hide** removes the band. It comes back on your next message.
- **Keep warm** turns on background pings before the cache expires, so the chat stays cached while you step away. Use **Stop keeping warm** to turn it off.

> **Warning: Keep warm costs tokens.** Keep warm sends small background requests to Claude. Each ping reads your chat from the cache. Those reads are billed, even though they cost a small fraction of a full rewrite (about 5 to 10%). The mod sends at most 6 pings per idle period, so the cost is bounded but not zero. Leave it off if you do not want to spend tokens while idle.

## Development

The mod is plain TypeScript under `hooks/` with types in `types/` and `.claude-plugin/types/`.

```bash
claude plugin validate .
claude plugin test .
```

`HANDOFF.md` has notes on the design target, and `reference/cache-warm-target.png` is the reference screenshot for the band.

## License

MIT. See [LICENSE](LICENSE).
