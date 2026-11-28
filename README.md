# cache-countdown

Shows how long the prompt cache stays warm, right above your prompt.

![cache-countdown band above the prompt](docs/cache-band-live.png)

## Install

```bash
/plugin marketplace add pixel-noir/claude-cache-countdown
/plugin install cache-countdown@pixel-noir
```

Restart Claude Code or start a new session.

## Use

| Button | Does |
|---|---|
| **Hide** | Hides the band. It returns on your next message. |
| **Keep warm** / **Stop keeping warm** | Sends small pings before the cache expires. |

The countdown goes green → yellow → orange → red as the cache nears expiry.

> ⚠️ **Keep warm spends tokens.** Each ping reads your chat from cache (about 5 to 10% of the full price). Max 6 pings per idle period. It is on by default; click **Stop keeping warm** to turn it off.

## License

MIT. See [LICENSE](LICENSE).
