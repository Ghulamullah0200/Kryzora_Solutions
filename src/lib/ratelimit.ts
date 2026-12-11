import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { prisma } from './prisma';

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: Date;
}

let upstashRedis: Redis | null = null;

function getUpstashRedis(): Redis | null {
  if (upstashRedis) return upstashRedis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    upstashRedis = new Redis({ url, token });
    return upstashRedis;
  }
  return null;
}

export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { key, limit, windowSeconds } = params;
  const redis = getUpstashRedis();

  if (redis) {
    try {
      const limiter = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
        prefix: 'kryzora_rl',
      });
      const res = await limiter.limit(key);
      return {
        success: res.success,
        remaining: res.remaining,
        resetAt: new Date(res.reset),
      };
    } catch (err) {
      console.warn('[ratelimit] Upstash failed, falling back to Postgres:', err);
    }
  }

  // PostgreSQL fallback when Upstash env vars are missing or unreachable
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowSeconds * 1000);

  try {
    const existing = await prisma.rateLimitEntry.findUnique({ where: { key } });
    if (!existing || existing.resetAt <= now) {
      await prisma.rateLimitEntry.upsert({
        where: { key },
        update: { count: 1, resetAt: nextReset },
        create: { key, count: 1, resetAt: nextReset },
      });
      return { success: true, remaining: Math.max(0, limit - 1), resetAt: nextReset };
    }

    if (existing.count >= limit) {
      return { success: false, remaining: 0, resetAt: existing.resetAt };
    }

    const updated = await prisma.rateLimitEntry.update({
      where: { key },
      data: { count: { increment: 1 } },
    });

    return {
      success: updated.count <= limit,
      remaining: Math.max(0, limit - updated.count),
      resetAt: updated.resetAt,
    };
  } catch (err) {
    // Fail open only if database is completely unavailable (e.g. cold healthcheck)
    console.warn('[ratelimit] Postgres fallback failed:', err);
    return { success: true, remaining: limit, resetAt: nextReset };
  }
}
