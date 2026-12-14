/**
 * Sliding Window In-Memory IP Rate Limiter
 * Restricts request frequency per IP address to prevent spam and DDoS attacks
 */

interface RateLimitStore {
  count: number;
  resetTime: number;
}

const ipMap = new Map<string, RateLimitStore>();
const MAX_ENTRIES = 10_000;

export function checkRateLimit(ip: string, limit = 60, windowMs = 60000): { allowed: boolean; remaining: number } {
  const now = Date.now();
  // Prune expired entries to prevent unbounded memory growth in long-lived servers.
  if (ipMap.size > MAX_ENTRIES) {
    for (const [key, entry] of ipMap.entries()) {
      if (now > entry.resetTime) ipMap.delete(key);
    }
  }
  const record = ipMap.get(ip);

  if (!record || now > record.resetTime) {
    ipMap.set(ip, { count: 1, resetTime: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (record.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  record.count += 1;
  return { allowed: true, remaining: limit - record.count };
}
