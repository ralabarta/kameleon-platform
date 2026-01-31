/**
 * API Metrics Middleware
 *
 * Provides comprehensive request metrics collection with:
 * - In-memory metrics collection for development
 * - Prometheus-compatible output format for production
 * - Request duration tracking
 * - Error rate monitoring
 *
 * @module metrics
 *
 * @example
 * ```typescript
 * // Access Prometheus metrics
 * GET /metrics
 *
 * // Example output:
 * // # HELP http_requests_total Total HTTP requests
 * // # TYPE http_requests_total counter
 * // http_requests_total{method="POST",path="/trpc/auth.login",status="200"} 42
 * ```
 */

import { Request, Response, NextFunction } from 'express';
import { logger, createLogger, logRequest, logResponse } from '../lib/logger';
import { RequestContext } from './request-id';

/**
 * Metrics data for a single request
 *
 * @property requestId - Unique request identifier for tracing
 * @property method - HTTP method (GET, POST, etc.)
 * @property path - Request path (normalized)
 * @property statusCode - HTTP response status code
 * @property durationMs - Request duration in milliseconds
 * @property tenantId - Tenant context if available
 * @property userId - User ID if authenticated
 */
export interface RequestMetrics {
  requestId: string;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  tenantId?: string;
  userId?: string;
}

/**
 * Metrics collector interface
 *
 * Defines the contract for metrics collection backends.
 */
export interface MetricsCollectorInterface {
  recordRequest(metrics: RequestMetrics): void;
  recordError(requestId: string, error: Error): void;
}

/**
 * Aggregated metrics for Prometheus output
 */
interface AggregatedMetrics {
  requestCount: Map<string, number>;
  errorCount: Map<string, number>;
  durationSum: Map<string, number>;
  durationCount: Map<string, number>;
}

/**
 * In-memory metrics collector
 *
 * Collects request metrics in memory for both development
 * debugging and Prometheus-compatible output.
 *
 * @example
 * ```typescript
 * const collector = new InMemoryMetricsCollector();
 * collector.recordRequest({ ... });
 * console.log(collector.getPrometheusOutput());
 * ```
 */
class InMemoryMetricsCollector implements MetricsCollectorInterface {
  /** Recent requests for debugging */
  private requests: RequestMetrics[] = [];
  private readonly maxSize = 1000;

  /** Aggregated metrics for Prometheus */
  private aggregated: AggregatedMetrics = {
    requestCount: new Map(),
    errorCount: new Map(),
    durationSum: new Map(),
    durationCount: new Map(),
  };

  /** Server start time for uptime calculation */
  private readonly startTime = Date.now();

  /**
   * Record a completed request
   *
   * @param metrics - Request metrics to record
   */
  recordRequest(metrics: RequestMetrics): void {
    // Store recent requests
    this.requests.push(metrics);
    if (this.requests.length > this.maxSize) {
      this.requests.shift();
    }

    // Aggregate for Prometheus
    const key = this.createKey(metrics.method, metrics.path, String(metrics.statusCode));
    
    this.aggregated.requestCount.set(
      key,
      (this.aggregated.requestCount.get(key) || 0) + 1
    );

    this.aggregated.durationSum.set(
      key,
      (this.aggregated.durationSum.get(key) || 0) + metrics.durationMs / 1000
    );

    this.aggregated.durationCount.set(
      key,
      (this.aggregated.durationCount.get(key) || 0) + 1
    );

    if (metrics.statusCode >= 400) {
      const errorKey = this.createKey(metrics.method, metrics.path, String(metrics.statusCode));
      this.aggregated.errorCount.set(
        errorKey,
        (this.aggregated.errorCount.get(errorKey) || 0) + 1
      );
    }
  }

  /**
   * Record a request error
   *
   * @param requestId - Request ID for correlation
   * @param error - Error that occurred
   */
  recordError(requestId: string, error: Error): void {
    logger.error({ requestId, error: error.message }, 'Request error');
  }

  /**
   * Get recent requests for debugging
   *
   * @param count - Number of recent requests to return
   * @returns Array of recent request metrics
   */
  getRecentRequests(count: number = 100): RequestMetrics[] {
    return this.requests.slice(-count);
  }

  /**
   * Calculate average response time
   *
   * @returns Average response time in milliseconds
   */
  getAverageResponseTime(): number {
    if (this.requests.length === 0) return 0;
    const total = this.requests.reduce((sum, r) => sum + r.durationMs, 0);
    return total / this.requests.length;
  }

  /**
   * Get slow requests above threshold
   *
   * @param thresholdMs - Threshold in milliseconds (default: 1000ms)
   * @returns Array of slow requests
   */
  getSlowRequests(thresholdMs: number = 1000): RequestMetrics[] {
    return this.requests.filter((r) => r.durationMs > thresholdMs);
  }

  /**
   * Get metrics summary
   *
   * @returns Object with key metrics summary
   */
  getSummary(): {
    totalRequests: number;
    averageResponseTimeMs: number;
    errorRate: number;
    uptimeSeconds: number;
  } {
    const errorRequests = this.requests.filter((r) => r.statusCode >= 400).length;
    
    return {
      totalRequests: this.requests.length,
      averageResponseTimeMs: Math.round(this.getAverageResponseTime() * 100) / 100,
      errorRate: this.requests.length > 0 
        ? Math.round((errorRequests / this.requests.length) * 10000) / 100 
        : 0,
      uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000),
    };
  }

  /**
   * Generate Prometheus-compatible metrics output
   *
   * @returns Metrics in Prometheus text exposition format
   *
   * @example
   * ```text
   * # HELP http_requests_total Total HTTP requests
   * # TYPE http_requests_total counter
   * http_requests_total{method="POST",path="/trpc/auth.login",status="200"} 42
   * ```
   */
  getPrometheusOutput(): string {
    const lines: string[] = [];
    const memUsage = process.memoryUsage();
    const uptime = Math.floor((Date.now() - this.startTime) / 1000);

    // Request counter
    lines.push('# HELP http_requests_total Total number of HTTP requests');
    lines.push('# TYPE http_requests_total counter');
    for (const [key, count] of this.aggregated.requestCount) {
      lines.push(`http_requests_total${key} ${count}`);
    }
    lines.push('');

    // Error counter
    lines.push('# HELP http_errors_total Total number of HTTP errors');
    lines.push('# TYPE http_errors_total counter');
    for (const [key, count] of this.aggregated.errorCount) {
      lines.push(`http_errors_total${key} ${count}`);
    }
    lines.push('');

    // Request duration
    lines.push('# HELP http_request_duration_seconds HTTP request duration in seconds');
    lines.push('# TYPE http_request_duration_seconds histogram');
    for (const [key, sum] of this.aggregated.durationSum) {
      const count = this.aggregated.durationCount.get(key) || 1;
      lines.push(`http_request_duration_seconds_sum${key} ${sum.toFixed(6)}`);
      lines.push(`http_request_duration_seconds_count${key} ${count}`);
    }
    lines.push('');

    // Process metrics
    lines.push('# HELP process_uptime_seconds Process uptime in seconds');
    lines.push('# TYPE process_uptime_seconds gauge');
    lines.push(`process_uptime_seconds ${uptime}`);
    lines.push('');

    lines.push('# HELP process_memory_bytes Process memory usage');
    lines.push('# TYPE process_memory_bytes gauge');
    lines.push(`process_memory_bytes{type="heap_used"} ${memUsage.heapUsed}`);
    lines.push(`process_memory_bytes{type="heap_total"} ${memUsage.heapTotal}`);
    lines.push(`process_memory_bytes{type="rss"} ${memUsage.rss}`);
    lines.push(`process_memory_bytes{type="external"} ${memUsage.external}`);
    lines.push('');

    lines.push('# HELP nodejs_version_info Node.js version');
    lines.push('# TYPE nodejs_version_info gauge');
    lines.push(`nodejs_version_info{version="${process.version}"} 1`);

    return lines.join('\n');
  }

  /**
   * Create a label key for metrics aggregation
   */
  private createKey(method: string, path: string, status: string): string {
    const normalizedPath = this.normalizePath(path);
    return `{method="${method}",path="${normalizedPath}",status="${status}"}`;
  }

  /**
   * Normalize paths to reduce cardinality
   *
   * Replaces UUIDs and numeric IDs with placeholders.
   */
  private normalizePath(path: string): string {
    return path
      .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:id')
      .replace(/\/\d+/g, '/:id')
      .replace(/\?.*$/, '');
  }
}

/**
 * Global metrics collector instance
 *
 * Singleton instance used throughout the application.
 */
export const metricsCollector = new InMemoryMetricsCollector();

/**
 * Track request start
 *
 * @param ctx - Request context
 * @param method - HTTP method
 * @param path - Request path
 */
export function startRequestTracking(
  ctx: RequestContext,
  method: string,
  path: string
): void {
  const reqLogger = createLogger({
    requestId: ctx.requestId,
    tenantId: ctx.tenantId,
    userId: ctx.userId,
  });

  logRequest(reqLogger, method, path);
}

/**
 * Track request completion
 *
 * @param ctx - Request context
 * @param method - HTTP method
 * @param path - Request path
 * @param statusCode - Response status code
 */
export function endRequestTracking(
  ctx: RequestContext,
  method: string,
  path: string,
  statusCode: number
): void {
  const durationMs = Date.now() - ctx.startTime;

  const reqLogger = createLogger({
    requestId: ctx.requestId,
    tenantId: ctx.tenantId,
    userId: ctx.userId,
  });

  logResponse(reqLogger, method, path, statusCode, durationMs);

  metricsCollector.recordRequest({
    requestId: ctx.requestId,
    method,
    path,
    statusCode,
    durationMs,
    tenantId: ctx.tenantId,
    userId: ctx.userId,
  });

  // Warn for slow requests
  if (durationMs > 2000) {
    reqLogger.warn({ durationMs }, 'Slow request detected');
  }
}

/**
 * Express middleware for request metrics collection
 *
 * Automatically tracks request duration and status.
 *
 * @example
 * ```typescript
 * import { metricsMiddleware } from './middleware/metrics';
 * app.use(metricsMiddleware);
 * ```
 */
export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  res.on('finish', () => {
    metricsCollector.recordRequest({
      requestId: (req as any).requestId || 'unknown',
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: Date.now() - startTime,
    });
  });

  next();
}

/**
 * Express handler for /metrics endpoint
 *
 * Returns Prometheus-compatible metrics output.
 *
 * @example
 * ```typescript
 * import { metricsHandler } from './middleware/metrics';
 * app.get('/metrics', metricsHandler);
 * ```
 */
export function metricsHandler(_req: Request, res: Response): void {
  res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.send(metricsCollector.getPrometheusOutput());
}
