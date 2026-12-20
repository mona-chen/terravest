import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

interface HttpError {
  status?: unknown;
  message?: unknown;
  stack?: unknown;
}

// Express recognises error handlers by their four parameters, so `_next` must stay.
export const errorHandler = (err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const e = (err ?? {}) as HttpError;
  const status = typeof e.status === 'number' && e.status >= 400 && e.status < 500 ? e.status : 500;
  const rawMessage = typeof e.message === 'string' ? e.message : 'Internal Server Error';

  if (status === 500) {
    // Without this, a server error in production leaves no trace.
    logger.error('Unhandled error', {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl,
      error: rawMessage,
      stack: typeof e.stack === 'string' ? e.stack : undefined,
    });
  }

  const message = status === 500 && process.env.NODE_ENV === 'production' ? 'Internal Server Error' : rawMessage;
  const response: { error: string; code: number; requestId?: string; stack?: unknown } = { error: message, code: status, requestId: req.id };
  if (process.env.NODE_ENV === 'development') response.stack = e.stack;
  res.status(status).json(response);
};
