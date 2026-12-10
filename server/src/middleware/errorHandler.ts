import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../config/logger.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  const status =
    message.includes('Unauthorized') || message.includes('Only the claimant')
      ? 403
      : message.includes('not found')
        ? 404
        : message.includes('Invalid') || message.includes('Only JPEG') || message.includes('Both owner')
          ? 400
          : 500;

  if (status >= 500) {
    logger.error('Unhandled API error', { message });
  }

  res.status(status).json({ error: message });
}
