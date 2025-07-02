import { Redis } from '@upstash/redis'

if (!process.env.NEXT_PUBLIC_UPSTASH_REDIS_REST_URL) {
  throw new Error('NEXT_PUBLIC_UPSTASH_REDIS_REST_URL is not defined')
}

if (!process.env.NEXT_PUBLIC_UPSTASH_REDIS_REST_TOKEN) {
  throw new Error('NEXT_PUBLIC_UPSTASH_REDIS_REST_TOKEN is not defined')
}

export const redis = new Redis({
  url: process.env.NEXT_PUBLIC_UPSTASH_REDIS_REST_URL,
  token: process.env.NEXT_PUBLIC_UPSTASH_REDIS_REST_TOKEN,
})