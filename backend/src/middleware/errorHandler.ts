import { NextFunction, Request, Response } from 'express';

export class ApplicationError extends Error {
  statusCode: number;

  details?: unknown;

  constructor(message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (error: unknown, req: Request, res: Response, _: NextFunction): void => {
  if (error instanceof ApplicationError) {
    res.status(error.statusCode).json({
      error: error.message,
      details: error.details,
    });
    return;
  }

  // eslint-disable-next-line no-console
  console.error('[UnhandledError]', error);

  res.status(500).json({
    error: 'An unexpected error occurred. Please try again later.',
  });
};

