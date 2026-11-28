// When the main loop's last request was sent, and how long the cache holds
// what that request wrote or read.
export type Cache = { at: number; ttlMs: number; tokens: number }

declare module 'claude-code' {
  interface PluginState {
    'cache-countdown': {
      cache: Cache | null
      now: number
      dismissed: boolean
      keepWarm: boolean
    }
  }
}
