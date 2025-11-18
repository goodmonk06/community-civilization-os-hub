/**
 * Structured logging utility
 * Provides context-aware logging with levels and metadata
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal'

export interface LogContext {
  [key: string]: unknown
}

export interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  context?: LogContext
  error?: Error
}

class Logger {
  private minLevel: LogLevel
  private context: LogContext = {}

  constructor(minLevel: LogLevel = 'info') {
    this.minLevel = minLevel
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error', 'fatal']
    return levels.indexOf(level) >= levels.indexOf(this.minLevel)
  }

  private formatEntry(entry: LogEntry): string {
    const { level, message, timestamp, context, error } = entry
    const contextStr = context && Object.keys(context).length > 0
      ? ` ${JSON.stringify(context)}`
      : ''
    const errorStr = error ? ` [${error.name}: ${error.message}]` : ''
    return `[${timestamp}] ${level.toUpperCase()}: ${message}${contextStr}${errorStr}`
  }

  private log(level: LogLevel, message: string, contextOrError?: LogContext | Error): void {
    if (!this.shouldLog(level)) return

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      context: { ...this.context },
    }

    if (contextOrError instanceof Error) {
      entry.error = contextOrError
    } else if (contextOrError) {
      entry.context = { ...entry.context, ...contextOrError }
    }

    const formatted = this.formatEntry(entry)

    // In production, you might send to a logging service
    // For now, use console with appropriate levels
    switch (level) {
      case 'debug':
        console.debug(formatted)
        break
      case 'info':
        console.log(formatted)
        break
      case 'warn':
        console.warn(formatted)
        break
      case 'error':
      case 'fatal':
        console.error(formatted)
        if (entry.error) {
          console.error(entry.error.stack)
        }
        break
    }
  }

  /**
   * Create a child logger with additional context
   */
  child(context: LogContext): Logger {
    const child = new Logger(this.minLevel)
    child.context = { ...this.context, ...context }
    return child
  }

  debug(message: string, context?: LogContext): void {
    this.log('debug', message, context)
  }

  info(message: string, context?: LogContext): void {
    this.log('info', message, context)
  }

  warn(message: string, contextOrError?: LogContext | Error): void {
    this.log('warn', message, contextOrError)
  }

  error(message: string, error?: Error | LogContext): void {
    this.log('error', message, error)
  }

  fatal(message: string, error?: Error): void {
    this.log('fatal', message, error)
  }
}

// Export singleton instance
export const logger = new Logger(
  (process.env.LOG_LEVEL as LogLevel) || (process.env.NODE_ENV === 'development' ? 'debug' : 'info')
)

// Export class for creating custom instances
export { Logger }
