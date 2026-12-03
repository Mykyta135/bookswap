import { AsyncLocalStorage } from 'node:async_hooks';
import { STATUS_CODES } from 'node:http';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  /** Written for people: the web app shows it as is. */
  message: string;
  /** What exactly failed validation, for developers. */
  details?: string[];
  /** Stable code for clients to branch on (Nest's `errorCode` option). */
  errorCode?: string;
  /** The trace id of this request in the logs, so a reported error can be found. */
  requestId?: string;
}

const INVALID_INPUT_MESSAGE = 'Some fields are missing or invalid.';
const SERVER_ERROR_MESSAGE = 'Something went wrong on our side. Try again in a moment.';

const reasonPhrase = (statusCode: number) => STATUS_CODES[statusCode] ?? 'Error';

const stringField = (body: object, key: string): string | undefined => {
  const value: unknown = Reflect.get(body, key);
  return typeof value === 'string' ? value : undefined;
};

export function toErrorBody(exception: unknown, requestId?: string): ApiErrorBody {
  if (!(exception instanceof HttpException)) {
    const statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    return { statusCode, error: reasonPhrase(statusCode), message: SERVER_ERROR_MESSAGE, requestId };
  }

  const statusCode = exception.getStatus();
  const response = exception.getResponse();
  const fields = typeof response === 'object' ? response : {};
  const rawMessage: unknown = typeof response === 'string' ? response : Reflect.get(fields, 'message');
  // The validation pipe reports every failing field; that list is for developers, not a form alert.
  const details = Array.isArray(rawMessage)
    ? rawMessage.filter((item) => typeof item === 'string')
    : undefined;
  const message = typeof rawMessage === 'string' ? rawMessage : INVALID_INPUT_MESSAGE;
  const errorCode = stringField(fields, 'errorCode');

  return {
    statusCode,
    error: stringField(fields, 'error') ?? reasonPhrase(statusCode),
    message: statusCode >= 500 ? SERVER_ERROR_MESSAGE : message,
    ...(details && { details }),
    ...(errorCode && { errorCode }),
    requestId,
  };
}

/** One error shape for every route, whichever layer threw: no stack traces or SQL reach the client. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    // Provided by ObserveModule; its store holds the trace id the logs carry.
    private readonly requestContext: AsyncLocalStorage<Map<string, unknown>>,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const traceId = this.requestContext.getStore()?.get('traceId');
    const body = toErrorBody(exception, typeof traceId === 'string' ? traceId : undefined);
    if (body.statusCode >= 500) {
      // The client gets a generic message, so the cause has to be in the logs.
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
      );
    }
    const { httpAdapter } = this.httpAdapterHost;
    httpAdapter.reply(host.switchToHttp().getResponse(), body, body.statusCode);
  }
}
