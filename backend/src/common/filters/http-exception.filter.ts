import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      throw exception;
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const defaultMessage = isHttpException
      ? exception.message
      : 'Internal server error';

    const exceptionResponse = isHttpException ? exception.getResponse() : null;

    let message = defaultMessage;
    let error = HttpStatus[statusCode] ?? 'Error';

    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (
      exceptionResponse &&
      typeof exceptionResponse === 'object'
    ) {
      const asObj = exceptionResponse as {
        message?: string | string[];
        error?: string;
      };
      if (Array.isArray(asObj.message)) {
        message = asObj.message.join(', ');
      } else if (typeof asObj.message === 'string') {
        message = asObj.message;
      }
      if (typeof asObj.error === 'string') {
        error = asObj.error;
      }
    }

    const code =
      statusCode === HttpStatus.UNAUTHORIZED
        ? 'UNAUTHORIZED'
        : statusCode === HttpStatus.FORBIDDEN
          ? 'FORBIDDEN'
          : statusCode >= 500
            ? 'INTERNAL_ERROR'
            : 'HTTP_ERROR';

    response.status(statusCode).json({
      statusCode,
      code,
      error,
      message,
      path: request.originalUrl,
      timestamp: new Date().toISOString(),
    });
  }
}
