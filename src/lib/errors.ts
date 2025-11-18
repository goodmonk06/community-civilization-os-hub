/**
 * Custom error classes and error handling utilities
 * Provides structured errors with codes and context
 */

export interface ErrorContext {
  [key: string]: unknown
}

export class AppError extends Error {
  public readonly code: string
  public readonly statusCode: number
  public readonly context?: ErrorContext
  public readonly isOperational: boolean

  constructor(
    message: string,
    code: string,
    statusCode: number = 500,
    context?: ErrorContext,
    isOperational: boolean = true
  ) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.statusCode = statusCode
    this.context = context
    this.isOperational = isOperational

    Error.captureStackTrace(this, this.constructor)
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      context: this.context,
      ...(process.env.NODE_ENV === 'development' && { stack: this.stack }),
    }
  }
}

// Validation Errors (400)
export class ValidationError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(message, 'VALIDATION_ERROR', 400, context)
  }
}

// Not Found Errors (404)
export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string, context?: ErrorContext) {
    const message = identifier
      ? `${resource} with identifier '${identifier}' not found`
      : `${resource} not found`
    super(message, 'NOT_FOUND', 404, context)
  }
}

// Conflict Errors (409)
export class ConflictError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(message, 'CONFLICT', 409, context)
  }
}

// Unauthorized Errors (401)
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized', context?: ErrorContext) {
    super(message, 'UNAUTHORIZED', 401, context)
  }
}

// Forbidden Errors (403)
export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden', context?: ErrorContext) {
    super(message, 'FORBIDDEN', 403, context)
  }
}

// Bad Request Errors (400)
export class BadRequestError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super(message, 'BAD_REQUEST', 400, context)
  }
}

// Internal Server Errors (500)
export class InternalServerError extends AppError {
  constructor(message: string = 'Internal server error', context?: ErrorContext) {
    super(message, 'INTERNAL_SERVER_ERROR', 500, context, false)
  }
}

// External Service Errors (502)
export class ExternalServiceError extends AppError {
  constructor(service: string, message?: string, context?: ErrorContext) {
    super(
      message || `External service '${service}' is unavailable`,
      'EXTERNAL_SERVICE_ERROR',
      502,
      { ...context, service }
    )
  }
}

// Rate Limit Errors (429)
export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded', context?: ErrorContext) {
    super(message, 'RATE_LIMIT_EXCEEDED', 429, context)
  }
}

/**
 * Check if an error is an operational error (expected)
 */
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational
  }
  return false
}

/**
 * Extract error message safely
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  if (typeof error === 'string') {
    return error
  }
  return 'An unknown error occurred'
}

/**
 * Extract error code safely
 */
export function getErrorCode(error: unknown): string {
  if (error instanceof AppError) {
    return error.code
  }
  return 'UNKNOWN_ERROR'
}

/**
 * Extract HTTP status code from error
 */
export function getStatusCode(error: unknown): number {
  if (error instanceof AppError) {
    return error.statusCode
  }
  return 500
}

/**
 * Format error for API response
 */
export function formatErrorResponse(error: unknown): {
  success: false
  error: string
  code: string
  statusCode: number
  context?: ErrorContext
  stack?: string
} {
  if (error instanceof AppError) {
    return {
      success: false,
      error: error.message,
      code: error.code,
      statusCode: error.statusCode,
      context: error.context,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
    }
  }

  if (error instanceof Error) {
    return {
      success: false,
      error: error.message,
      code: 'UNKNOWN_ERROR',
      statusCode: 500,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
    }
  }

  return {
    success: false,
    error: 'An unknown error occurred',
    code: 'UNKNOWN_ERROR',
    statusCode: 500,
  }
}
