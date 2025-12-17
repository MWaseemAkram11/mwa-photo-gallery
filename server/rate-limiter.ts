export interface RateLimitResult {
  allowed: boolean;
  retryAfter?: number;
}

interface RequestRecord {
  count: number;
  resetTime: number;
}

export class RateLimiter {
  private requests = new Map<string, RequestRecord>();
  private readonly MAX_REQUESTS = 10;
  private readonly WINDOW_MS = 60000;

  check(ip: string): RateLimitResult {
    const now = Date.now();
    const record = this.requests.get(ip);

    if (record && now > record.resetTime) {
      this.requests.delete(ip);
    }

    if (!record || now > record.resetTime) {
      this.requests.set(ip, { count: 1, resetTime: now + this.WINDOW_MS });
      return { allowed: true };
    }

    if (record.count >= this.MAX_REQUESTS) {
      const retryAfter = Math.ceil((record.resetTime - now) / 1000);
      return { allowed: false, retryAfter };
    }

    record.count++;
    return { allowed: true };
  }

  cleanup(): void {
    const now = Date.now();
    for (const [ip, record] of this.requests.entries()) {
      if (now > record.resetTime) {
        this.requests.delete(ip);
      }
    }
  }
}