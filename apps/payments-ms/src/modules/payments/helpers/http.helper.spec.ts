import { Logger } from '@nestjs/common';

import { createAxiosConfig, handleHttpError } from './http.helper';

describe('http.helper', () => {
  it('createAxiosConfig arma el header JSON con Bearer token', () => {
    expect(createAxiosConfig('token-abc')).toEqual({
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-abc',
      },
    });
  });

  it('handleHttpError registra el error y lanza un error genérico', () => {
    const logger = { error: jest.fn() } as unknown as Logger;

    expect(() => handleHttpError(new Error('paypal down'), logger)).toThrow(
      'Error during HTTP request',
    );
    expect(logger.error).toHaveBeenCalledWith(
      'Error during HTTP request:',
      'paypal down',
    );
  });
});
