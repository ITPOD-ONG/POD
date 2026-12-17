import type { Response } from 'express';
import type { FieldError } from './httpError.ts';

export type SuccessBody<T> = { success: true; payload: T };
export type FailureBody = { success: false; message: string; errors?: readonly FieldError[] };

export function sendSuccess(res: Response, payload: unknown, status = 200): void {
  const body: SuccessBody<unknown> = { success: true, payload };
  res.status(status).json(body);
}

export function sendFailure(
  res: Response,
  status: number,
  message: string,
  errors?: readonly FieldError[],
): void {
  const body: FailureBody = errors?.length
    ? { success: false, message, errors }
    : { success: false, message };
  res.status(status).json(body);
}
