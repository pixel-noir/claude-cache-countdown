<p align="center">
  <img src="docs/banner.svg" alt="cache-countdown" width="100%">
</p>

<p align="center">
  <b>A colored band above your prompt that shows how long the prompt cache stays warm.</b><br>
  Reply before it goes cold and you pay a fraction of the price for the same chat.
</p>

<p align="center">
  <img src="docs/cache-band-animated.svg" alt="Animated countdown: the timer runs from 5:00 to 0:00, the bar drains and turns green, yellow, orange, red" width="760">
</p>

## Install

```bash
/plugin marketplace add pixel-noir/claude-cache-countdown
/plugin install cache-countdown@pixel-noir
```

Restart Claude Code or start a new session.

## What you see

- **Timer**: time left before the cache expires, `M:SS`.
- **Bar**: share of the cache lifetime still left.
- **Colors**: green, then yellow, orange and red as the cache nears expiry.
- **Cache cold**: shown once the cache has expired. Your next message rewrites the whole chat.

## Buttons

| Button | Does |
|---|---|
| **Hide** | Hides the band. It returns on your next message. |
| **Keep warm** / **Stop keeping warm** | Sends small pings before the cache expires. |

> ⚠️ **Keep warm spends tokens.** Each ping reads your chat from cache (about 5 to 10% of the full price). Max 6 pings per idle period. It is on by default; click **Stop keeping warm** to turn it off.

## License

MIT. See [LICENSE](LICENSE).
