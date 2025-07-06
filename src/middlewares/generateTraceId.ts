import { Request, Response, NextFunction } from 'express';
import { generateCompactUUID } from '../util';

export const generateTraceId = (_: Request, res: Response, next: NextFunction) => {
  res.locals.traceId = generateCompactUUID();
  next();
};
