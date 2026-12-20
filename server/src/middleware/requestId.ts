import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

declare module 'express-serve-static-core' {
  interface Request {
    /** Correlates log lines and error responses with one request. */
    id?: string;
  }
}

const SAFE_ID = /^[A-Za-z0-9._-]{1,100}$/;

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const headerId = req.headers['x-request-id'];
  // Only reuse an incoming id when it is short and plain, so it can't pollute logs.
  const id = typeof headerId === 'string' && SAFE_ID.test(headerId) ? headerId : randomUUID();
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
};
