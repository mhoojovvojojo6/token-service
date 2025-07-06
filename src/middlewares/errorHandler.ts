import { Request, Response, NextFunction } from 'express';
import { appLogger } from '../logger/logger';

export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  appLogger.error(err.stack);

  res.status(500).json({
    success: false,
    error: err.message || 'Internal Server Error',
  });
};
