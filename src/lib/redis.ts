import { Redis } from '@upstash/redis'

type RedisClient = {
  get<T = unknown>(key: string): Promise<T | null>
  set(key: string, value: unknown): Promise<unknown>
  incr(key: string): Promise<number>
}

const url = process.env.UPSTASH_REDIS_REST_URL
const token = process.env.UPSTASH_REDIS_REST_TOKEN

let client: RedisClient

if (url && token) {
  const upstash = new Redis({ url, token })
  client = {
    get: (key) => upstash.get(key),
    set: (key, value) => upstash.set(key, value),
    incr: (key) => upstash.incr(key),
  }
} else {
  const store = new Map<string, unknown>()
  client = {
    async get<T = unknown>(key: string): Promise<T | null> {
      return store.has(key) ? (store.get(key) as T) : null
    },
    async set(key: string, value: unknown): Promise<unknown> {
      store.set(key, value)
      return 'OK'
    },
    async incr(key: string): Promise<number> {
      const current = store.get(key)
      const next = (typeof current === 'number' ? current : Number(current) || 0) + 1
      store.set(key, next)
      return next
    },
  }
}

export const redis: RedisClient = client