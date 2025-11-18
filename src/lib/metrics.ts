/**
 * Metrics collection and aggregation
 * Provides in-memory metrics with export capability
 */

export type MetricType = 'counter' | 'gauge' | 'histogram'

export interface MetricLabels {
  [key: string]: string | number
}

export interface Metric {
  name: string
  type: MetricType
  value: number
  labels?: MetricLabels
  timestamp: number
}

interface CounterState {
  value: number
  labels?: MetricLabels
}

interface GaugeState {
  value: number
  labels?: MetricLabels
}

interface HistogramState {
  values: number[]
  labels?: MetricLabels
}

class MetricsCollector {
  private counters: Map<string, CounterState> = new Map()
  private gauges: Map<string, GaugeState> = new Map()
  private histograms: Map<string, HistogramState> = new Map()

  private getKey(name: string, labels?: MetricLabels): string {
    if (!labels || Object.keys(labels).length === 0) return name
    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}="${v}"`)
      .join(',')
    return `${name}{${labelStr}}`
  }

  /**
   * Increment a counter metric
   */
  incrementCounter(name: string, labels?: MetricLabels, value: number = 1): void {
    const key = this.getKey(name, labels)
    const existing = this.counters.get(key)

    if (existing) {
      existing.value += value
    } else {
      this.counters.set(key, { value, labels })
    }
  }

  /**
   * Set a gauge metric to a specific value
   */
  setGauge(name: string, value: number, labels?: MetricLabels): void {
    const key = this.getKey(name, labels)
    this.gauges.set(key, { value, labels })
  }

  /**
   * Record a value in a histogram
   */
  recordHistogram(name: string, value: number, labels?: MetricLabels): void {
    const key = this.getKey(name, labels)
    const existing = this.histograms.get(key)

    if (existing) {
      existing.values.push(value)
    } else {
      this.histograms.set(key, { values: [value], labels })
    }
  }

  /**
   * Get all metrics in a standardized format
   */
  getMetrics(): Metric[] {
    const metrics: Metric[] = []
    const now = Date.now()

    // Export counters
    for (const [name, state] of this.counters.entries()) {
      metrics.push({
        name: name.split('{')[0],
        type: 'counter',
        value: state.value,
        labels: state.labels,
        timestamp: now,
      })
    }

    // Export gauges
    for (const [name, state] of this.gauges.entries()) {
      metrics.push({
        name: name.split('{')[0],
        type: 'gauge',
        value: state.value,
        labels: state.labels,
        timestamp: now,
      })
    }

    // Export histograms (as summary statistics)
    for (const [name, state] of this.histograms.entries()) {
      const values = state.values
      if (values.length === 0) continue

      const sorted = [...values].sort((a, b) => a - b)
      const sum = values.reduce((a, b) => a + b, 0)
      const count = values.length

      metrics.push({
        name: name.split('{')[0],
        type: 'histogram',
        value: sum / count, // mean
        labels: {
          ...state.labels,
          count,
          min: sorted[0],
          max: sorted[sorted.length - 1],
          p50: sorted[Math.floor(count * 0.5)],
          p95: sorted[Math.floor(count * 0.95)],
          p99: sorted[Math.floor(count * 0.99)],
        },
        timestamp: now,
      })
    }

    return metrics
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.counters.clear()
    this.gauges.clear()
    this.histograms.clear()
  }

  /**
   * Export metrics as Prometheus-compatible text format
   */
  exportPrometheus(): string {
    const lines: string[] = []

    for (const [name, state] of this.counters.entries()) {
      const metricName = name.split('{')[0]
      const labelStr = state.labels
        ? '{' + Object.entries(state.labels).map(([k, v]) => `${k}="${v}"`).join(',') + '}'
        : ''
      lines.push(`# TYPE ${metricName} counter`)
      lines.push(`${metricName}${labelStr} ${state.value}`)
    }

    for (const [name, state] of this.gauges.entries()) {
      const metricName = name.split('{')[0]
      const labelStr = state.labels
        ? '{' + Object.entries(state.labels).map(([k, v]) => `${k}="${v}"`).join(',') + '}'
        : ''
      lines.push(`# TYPE ${metricName} gauge`)
      lines.push(`${metricName}${labelStr} ${state.value}`)
    }

    return lines.join('\n')
  }
}

// Export singleton instance
export const metrics = new MetricsCollector()

// Export class for custom instances
export { MetricsCollector }

// Convenience functions
export const incrementCounter = (name: string, labels?: MetricLabels, value?: number) =>
  metrics.incrementCounter(name, labels, value)

export const setGauge = (name: string, value: number, labels?: MetricLabels) =>
  metrics.setGauge(name, value, labels)

export const recordHistogram = (name: string, value: number, labels?: MetricLabels) =>
  metrics.recordHistogram(name, value, labels)
