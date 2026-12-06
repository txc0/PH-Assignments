import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/appError";

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: { field: string; message: string }[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (err.code === "23505") {
    statusCode = 409;
    message = "Email already registered";
  } else if (["23514", "22P02", "23503"].includes(err.code)) {
    statusCode = 400;
    message = "Invalid input";
  }

  if (statusCode === 500) console.error(err.stack);

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
};

export default globalErrorHandler;