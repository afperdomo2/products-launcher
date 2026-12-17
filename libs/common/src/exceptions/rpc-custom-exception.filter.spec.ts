import { ArgumentsHost } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';

import { RpcCustomExceptionFilter } from './rpc-custom-exception.filter';

describe('RpcCustomExceptionFilter', () => {
  const filter = new RpcCustomExceptionFilter();
  let response: { status: jest.Mock; json: jest.Mock };
  let host: ArgumentsHost;

  beforeEach(() => {
    response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    host = {
      switchToHttp: () => ({ getResponse: () => response }),
    } as unknown as ArgumentsHost;
  });

  it('mapea un error RPC con statusCode y message al status HTTP indicado', () => {
    const exception = new RpcException({
      statusCode: 400,
      message: 'User already exists',
    });

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 400,
      message: 'User already exists',
    });
  });

  it('mapea "Empty response" a status 500 con el mensaje recortado', () => {
    const exception = new RpcException('Empty response (NATS)');

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Empty response',
    });
  });

  it('usa el fallback 500 con statusCode 400 en el body para errores string', () => {
    const exception = new RpcException('boom');

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 400,
      message: 'boom',
    });
  });

  it('usa el fallback si el objeto error no tiene message', () => {
    const exception = new RpcException({ statusCode: 400 });

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 400,
      message: { statusCode: 400 },
    });
  });
});
