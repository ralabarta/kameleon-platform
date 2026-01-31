/**
 * Worker Job Metrics
 *
 * Tracks and exposes worker job metrics for monitoring.
 */

import { Job } from 'bullmq';

/**
 * Metric types
 */
interface JobMetric {
  queue: string;
  jobName: string;
  status: 'started' | 'completed' | 'failed' | 'stalled';
  duration?: number;
  error?: string;
  timestamp: Date;
}

/**
 * Aggregated metrics
 */
interface QueueMetrics {
  processed: number;
  completed: number;
  failed: number;
  avgDurationMs: number;
  maxDurationMs: number;
  minDurationMs: number;
  lastProcessed: Date | null;
  errorRate: number;
}

/**
 * In-memory metrics store
 * In production, send to Datadog/Prometheus
 */
class MetricsCollector {
  private metrics: JobMetric[] = [];
  private maxMetrics = 10000; // Keep last 10k metrics
  private aggregates: Map<string, QueueMetrics> = new Map();

  /**
   * Record job started
   */
  recordJobStarted(job: Job): void {
    this.addMetric({
      queue: job.queueName,
      jobName: job.name,
      status: 'started',
      timestamp: new Date(),
    });
  }

  /**
   * Record job completed
   */
  recordJobCompleted(job: Job, durationMs: number): void {
    this.addMetric({
      queue: job.queueName,
      jobName: job.name,
      status: 'completed',
      duration: durationMs,
      timestamp: new Date(),
    });

    this.updateAggregates(job.queueName, 'completed', durationMs);
  }

  /**
   * Record job failed
   */
  recordJobFailed(job: Job, error: Error, durationMs: number): void {
    this.addMetric({
      queue: job.queueName,
      jobName: job.name,
      status: 'failed',
      duration: durationMs,
      error: error.message,
      timestamp: new Date(),
    });

    this.updateAggregates(job.queueName, 'failed', durationMs);
  }

  /**
   * Record job stalled
   */
  recordJobStalled(jobId: string, queueName: string): void {
    this.addMetric({
      queue: queueName,
      jobName: 'unknown',
      status: 'stalled',
      timestamp: new Date(),
    });
  }

  /**
   * Add metric to store
   */
  private addMetric(metric: JobMetric): void {
    this.metrics.push(metric);

    // Trim old metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }

    // Log for external monitoring tools
    console.log('[JobMetrics]', JSON.stringify({
      ...metric,
      timestamp: metric.timestamp.toISOString(),
    }));
  }

  /**
   * Update aggregate metrics
   */
  private updateAggregates(
    queue: string,
    status: 'completed' | 'failed',
    durationMs: number
  ): void {
    const existing = this.aggregates.get(queue) || {
      processed: 0,
      completed: 0,
      failed: 0,
      avgDurationMs: 0,
      maxDurationMs: 0,
      minDurationMs: Infinity,
      lastProcessed: null,
      errorRate: 0,
    };

    existing.processed++;
    existing.lastProcessed = new Date();

    if (status === 'completed') {
      existing.completed++;
    } else {
      existing.failed++;
    }

    // Update duration stats
    existing.avgDurationMs =
      (existing.avgDurationMs * (existing.processed - 1) + durationMs) /
      existing.processed;
    existing.maxDurationMs = Math.max(existing.maxDurationMs, durationMs);
    existing.minDurationMs = Math.min(existing.minDurationMs, durationMs);

    // Error rate
    existing.errorRate = existing.failed / existing.processed;

    this.aggregates.set(queue, existing);
  }

  /**
   * Get metrics for queue
   */
  getQueueMetrics(queue: string): QueueMetrics | null {
    return this.aggregates.get(queue) || null;
  }

  /**
   * Get all queue metrics
   */
  getAllMetrics(): Map<string, QueueMetrics> {
    return new Map(this.aggregates);
  }

  /**
   * Get recent metrics
   */
  getRecentMetrics(limit = 100): JobMetric[] {
    return this.metrics.slice(-limit);
  }

  /**
   * Get error summary
   */
  getErrorSummary(): Array<{
    queue: string;
    jobName: string;
    error: string;
    count: number;
  }> {
    const errors = new Map<string, number>();

    for (const metric of this.metrics) {
      if (metric.status === 'failed' && metric.error) {
        const key = `${metric.queue}:${metric.jobName}:${metric.error}`;
        errors.set(key, (errors.get(key) || 0) + 1);
      }
    }

    return Array.from(errors.entries())
      .map(([key, count]) => {
        const [queue, jobName, ...errorParts] = key.split(':');
        return { queue, jobName, error: errorParts.join(':'), count };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);
  }

  /**
   * Reset metrics
   */
  reset(): void {
    this.metrics = [];
    this.aggregates.clear();
  }

  /**
   * Export metrics in Prometheus format
   */
  toPrometheusFormat(): string {
    const lines: string[] = [
      '# HELP worker_jobs_processed_total Total number of jobs processed',
      '# TYPE worker_jobs_processed_total counter',
    ];

    for (const [queue, metrics] of this.aggregates) {
      const queueLabel = queue.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(`worker_jobs_processed_total{queue="${queueLabel}"} ${metrics.processed}`);
      lines.push(`worker_jobs_completed_total{queue="${queueLabel}"} ${metrics.completed}`);
      lines.push(`worker_jobs_failed_total{queue="${queueLabel}"} ${metrics.failed}`);
      lines.push(`worker_job_duration_avg_ms{queue="${queueLabel}"} ${metrics.avgDurationMs.toFixed(2)}`);
      lines.push(`worker_job_error_rate{queue="${queueLabel}"} ${metrics.errorRate.toFixed(4)}`);
    }

    return lines.join('\n');
  }
}

// Singleton instance
export const jobMetrics = new MetricsCollector();

/**
 * Middleware for automatic job metrics
 */
export function withMetrics<T>(
  handler: (job: Job) => Promise<T>
): (job: Job) => Promise<T> {
  return async (job: Job): Promise<T> => {
    const startTime = Date.now();
    jobMetrics.recordJobStarted(job);

    try {
      const result = await handler(job);
      const duration = Date.now() - startTime;
      jobMetrics.recordJobCompleted(job, duration);
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      jobMetrics.recordJobFailed(job, error as Error, duration);
      throw error;
    }
  };
}

export default jobMetrics;
