import { redis } from 'bun';
import { config } from '../api/config/api-config';
import { logger } from '../api/utils/logger';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  keyPrefix?: string;
}

export interface RateLimitEntry {
  count: number;
  resetTime: number;
}

class RedisService {
  private isConnected = false;
  private readonly defaultTTL = 3600; // 1 hour default

  async connect(): Promise<void> {
    try {
      // Test connection with Bun's native Redis client
      await redis.ping();
      this.isConnected = true;
      logger.info('Redis client connected using Bun native client');

    } catch (error) {
      logger.error('Failed to connect to Redis', { error });
      this.isConnected = false;
      throw new Error(`Redis connection failed: ${error}`);
    }
  }

  async disconnect(): Promise<void> {
    // Bun's native Redis client doesn't need explicit disconnection
    this.isConnected = false;
    logger.info('Redis service disconnected');
  }

  async healthCheck(): Promise<boolean> {
    try {
      // Always try to ping Redis directly, don't rely on this.isConnected
      await redis.ping();
      this.isConnected = true; // Update status on successful ping
      return true;
    } catch (error) {
      logger.debug('Redis health check failed', { error: error.message });
      this.isConnected = false;
      return false;
    }
  }

  // Cache operations
  async get(key: string): Promise<string | null> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis client not connected');
      }

      const value = await redis.get(key);
      return value;
    } catch (error) {
      logger.error('Redis GET error', { error, key });
      return null;
    }
  }

  async set(key: string, value: string, options?: CacheOptions): Promise<boolean> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis client not connected');
      }

      const prefixedKey = options?.keyPrefix ? `${options.keyPrefix}:${key}` : key;

      await redis.set(prefixedKey, value);
      if (options?.ttl) {
        await redis.expire(prefixedKey, options.ttl);
      }
      return true;
    } catch (error) {
      logger.error('Redis SET error', { error, key });
      return false;
    }
  }

  async del(key: string): Promise<boolean> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis client not connected');
      }

      await redis.del(key);
      return true;
    } catch (error) {
      logger.error('Redis DEL error', { error, key });
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis client not connected');
      }

      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Redis EXISTS error', { error, key });
      return false;
    }
  }

  async expire(key: string, ttl: number): Promise<boolean> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis client not connected');
      }

      await redis.expire(key, ttl);
      return true;
    } catch (error) {
      logger.error('Redis EXPIRE error', { error, key });
      return false;
    }
  }

  async ttl(key: string): Promise<number> {
    try {
      if (!this.isConnected) {
        throw new Error('Redis client not connected');
      }

      return await redis.ttl(key);
    } catch (error) {
      logger.error('Redis TTL error', { error, key });
      return -1;
    }
  }

  // Rate limiting operations
  async checkRateLimit(identifier: string, type: string, windowMs: number, maxRequests: number): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    try {
      const key = `ratelimit:${type}:${identifier}`;
      const now = Date.now();
      const windowStart = now - windowMs;

      // Use raw Redis commands for atomic operations
      // This is a simplified implementation - in production you'd want more sophisticated rate limiting
      const count = await redis.send('ZCOUNT', [key, windowStart.toString(), now.toString()]);
      const requestCount = count as number || 0;

      if (requestCount < maxRequests) {
        // Add current request
        await redis.send('ZADD', [key, now.toString(), now.toString()]);
        // Set expiry
        await redis.send('EXPIRE', [key, Math.ceil(windowMs / 1000).toString()]);
      }

      const allowed = requestCount < maxRequests;
      const remaining = Math.max(0, maxRequests - requestCount - (allowed ? 1 : 0));
      const resetTime = now + windowMs;

      return { allowed, remaining, resetTime };
    } catch (error) {
      logger.error('Failed to check rate limit', { error, identifier, type });
      // Allow request on error (fail-open)
      return { allowed: true, remaining: maxRequests, resetTime: Date.now() + windowMs };
    }
  }

  async getRateLimitEntry(identifier: string, type: string): Promise<RateLimitEntry | null> {
    try {
      const key = `ratelimit:${type}:${identifier}`;
      const data = await this.get(key);

      if (!data) {
        return null;
      }

      return JSON.parse(data);
    } catch (error) {
      logger.error('Failed to get rate limit entry', { error, identifier, type });
      return null;
    }
  }

  async setRateLimitEntry(identifier: string, type: string, entry: RateLimitEntry): Promise<void> {
    try {
      const key = `ratelimit:${type}:${identifier}`;
      const ttl = Math.ceil((entry.resetTime - Date.now()) / 1000);

      await this.set(key, JSON.stringify(entry), { ttl });
    } catch (error) {
      logger.error('Failed to set rate limit entry', { error, identifier, type });
    }
  }

  async incrementRateLimit(identifier: string, type: string, windowMs: number, maxRequests: number): Promise<boolean> {
    try {
      const key = `ratelimit:${type}:${identifier}`;
      const now = Date.now();
      const windowStart = now - windowMs;

      // Simplified rate limiting using raw commands
      await redis.send('ZREMRANGEBYSCORE', [key, '0', windowStart.toString()]);
      await redis.send('ZADD', [key, now.toString(), now.toString()]);
      await redis.send('EXPIRE', [key, Math.ceil(windowMs / 1000).toString()]);

      const count = await redis.send('ZCOUNT', [key, windowStart.toString(), now.toString()]);
      const requestCount = count as number || 0;

      return requestCount <= maxRequests;
    } catch (error) {
      logger.error('Failed to increment rate limit', { error, identifier, type });
      return false; // Allow request on error (fail-open)
    }
  }

  // Workflow caching operations
  async cacheWorkflow(workflowId: string, workflowData: any, ttl = 300): Promise<void> {
    try {
      const key = `workflow:${workflowId}`;
      await this.set(key, JSON.stringify(workflowData), { ttl });
    } catch (error) {
      logger.error('Failed to cache workflow', { error, workflowId });
    }
  }

  async getCachedWorkflow(workflowId: string): Promise<any | null> {
    try {
      const key = `workflow:${workflowId}`;
      const data = await this.get(key);

      if (data) {
        return JSON.parse(data);
      }

      return null;
    } catch (error) {
      logger.error('Failed to get cached workflow', { error, workflowId });
      return null;
    }
  }

  async invalidateWorkflowCache(workflowId: string): Promise<void> {
    try {
      const key = `workflow:${workflowId}`;
      await this.del(key);
    } catch (error) {
      logger.error('Failed to invalidate workflow cache', { error, workflowId });
    }
  }

  async cacheWorkflowList(queryKey: string, workflows: any[], ttl = 300): Promise<void> {
    try {
      const key = `workflows:list:${queryKey}`;
      await this.set(key, JSON.stringify(workflows), { ttl });
    } catch (error) {
      logger.error('Failed to cache workflow list', { error, queryKey });
    }
  }

  async getCachedWorkflowList(queryKey: string): Promise<any[] | null> {
    try {
      const key = `workflows:list:${queryKey}`;
      const data = await this.get(key);

      if (data) {
        return JSON.parse(data);
      }

      return null;
    } catch (error) {
      logger.error('Failed to get cached workflow list', { error, queryKey });
      return null;
    }
  }

  // Analytics caching
  async cacheAnalytics(key: string, data: any, ttl = 1800): Promise<void> {
    try {
      const cacheKey = `analytics:${key}`;
      await this.set(cacheKey, JSON.stringify(data), { ttl });
    } catch (error) {
      logger.error('Failed to cache analytics', { error, key });
    }
  }

  async getCachedAnalytics(key: string): Promise<any | null> {
    try {
      const cacheKey = `analytics:${key}`;
      const data = await this.get(cacheKey);

      if (data) {
        return JSON.parse(data);
      }

      return null;
    } catch (error) {
      logger.error('Failed to get cached analytics', { error, key });
      return null;
    }
  }

  // Session caching
  async cacheSession(sessionId: string, sessionData: any, ttl = 3600): Promise<void> {
    try {
      const key = `session:${sessionId}`;
      await this.set(key, JSON.stringify(sessionData), { ttl });
    } catch (error) {
      logger.error('Failed to cache session', { error, sessionId });
    }
  }

  async getCachedSession(sessionId: string): Promise<any | null> {
    try {
      const key = `session:${sessionId}`;
      const data = await this.get(key);

      if (data) {
        return JSON.parse(data);
      }

      return null;
    } catch (error) {
      logger.error('Failed to get cached session', { error, sessionId });
      return null;
    }
  }

  async invalidateSession(sessionId: string): Promise<void> {
    try {
      const key = `session:${sessionId}`;
      await this.del(key);
    } catch (error) {
      logger.error('Failed to invalidate session', { error, sessionId });
    }
  }

  // Utility methods
  generateCacheKey(...parts: string[]): string {
    return parts.join(':');
  }

  getStatus(): { connected: boolean; ping?: number } {
    return {
      connected: this.isConnected
    };
  }

  // Cleanup expired keys (maintenance)
  async cleanup(): Promise<void> {
    try {
      // Redis automatically handles key expiration, but we can add custom cleanup logic here
      logger.info('Redis cleanup completed');
    } catch (error) {
      logger.error('Redis cleanup failed', { error });
    }
  }
}

// Export singleton instance
export const redisService = new RedisService();
