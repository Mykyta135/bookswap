import { BadRequestException, ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { toErrorBody } from './api-exception.filter.js';

describe('toErrorBody', () => {
  it('answers an unexpected error with 500 and a generic message, never its text', () => {
    const body = toErrorBody(new Error('relation "User" does not exist at db:5432'), 'trace-1');

    expect(body).toEqual({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Something went wrong on our side. Try again in a moment.',
      requestId: 'trace-1',
    });
    expect(JSON.stringify(body)).not.toContain('db:5432');
  });

  it('hides the message of a deliberate 5xx too', () => {
    expect(toErrorBody(new ServiceUnavailableException('redis at 10.0.0.3 refused')).message).not.toContain(
      'redis',
    );
  });

  it('passes a deliberate 4xx message through', () => {
    expect(toErrorBody(new ConflictException('You have already requested this book'))).toMatchObject({
      statusCode: 409,
      error: 'Conflict',
      message: 'You have already requested this book',
    });
  });

  it('moves a list of validation messages into details', () => {
    const body = toErrorBody(new BadRequestException(['name: Too small', 'email: Invalid input']));
    expect(body.message).toBe('Some fields are missing or invalid.');
    expect(body.details).toEqual(['name: Too small', 'email: Invalid input']);
  });

  it('keeps a machine-readable error code', () => {
    expect(
      toErrorBody(new BadRequestException('Weak password', { errorCode: 'WEAK_PASSWORD' })).errorCode,
    ).toBe('WEAK_PASSWORD');
  });
});
