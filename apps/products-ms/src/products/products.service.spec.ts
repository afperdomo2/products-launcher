import { HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';

import { ProductsService } from './products.service';

const expectRpcError = async (
  promise: Promise<unknown>,
  statusCode: number,
  message: string,
) => {
  let error: any;
  try {
    await promise;
  } catch (err) {
    error = err;
  }
  expect(error).toBeInstanceOf(RpcException);
  expect(error.getError()).toEqual({ statusCode, message });
};

describe('ProductsService', () => {
  let service: ProductsService;
  let productMock: Record<string, jest.Mock>;

  const product = {
    id: '0190f1a0-7b2c-7d3e-8f4a-123456789abc',
    name: 'Producto',
    description: 'Descripción',
    price: 10,
    stock: 5,
    available: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProductsService();
    productMock = {
      create: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    Object.defineProperty(service, 'product', {
      value: productMock,
      configurable: true,
    });
  });

  it('create delega en el modelo product', async () => {
    const dto = {
      name: 'Producto',
      description: 'Descripción',
      price: 10,
      stock: 5,
    };
    productMock.create.mockResolvedValue(product);

    await expect(service.create(dto as any)).resolves.toBe(product);
    expect(productMock.create).toHaveBeenCalledWith({ data: dto });
  });

  it('findAll pagina solo productos disponibles y calcula la metadata', async () => {
    productMock.count.mockResolvedValue(25);
    productMock.findMany.mockResolvedValue([product]);

    const result = await service.findAll({ page: 2, limit: 10 } as any);

    expect(productMock.count).toHaveBeenCalledWith({
      where: { available: true },
    });
    expect(productMock.findMany).toHaveBeenCalledWith({
      where: { available: true },
      take: 10,
      skip: 10,
      orderBy: [{ available: 'desc' }, { id: 'desc' }],
    });
    expect(result).toEqual({
      meta: { page: 2, totalRows: 25, totalPages: 3 },
      data: [product],
    });
  });

  it('findAllAdmin pagina todos los productos sin filtrar disponibilidad', async () => {
    productMock.count.mockResolvedValue(12);
    productMock.findMany.mockResolvedValue([product]);

    const result = await service.findAllAdmin({ page: 1, limit: 10 } as any);

    expect(productMock.count).toHaveBeenCalledWith();
    expect(productMock.findMany).toHaveBeenCalledWith({
      take: 10,
      skip: 0,
      orderBy: [{ available: 'desc' }, { id: 'desc' }],
    });
    expect(result).toEqual({
      meta: { page: 1, totalRows: 12, totalPages: 2 },
      data: [product],
    });
  });

  it('findOne devuelve el producto disponible', async () => {
    productMock.findUnique.mockResolvedValue(product);

    await expect(service.findOne(product.id)).resolves.toBe(product);
    expect(productMock.findUnique).toHaveBeenCalledWith({
      where: { id: product.id, available: true },
    });
  });

  it('findOne lanza NOT_FOUND si el producto no existe o no está disponible', async () => {
    productMock.findUnique.mockResolvedValue(null);

    await expectRpcError(
      service.findOne('product-id'),
      HttpStatus.NOT_FOUND,
      'Product #product-id not found',
    );
  });

  it('update actualiza un producto existente', async () => {
    productMock.findUnique.mockResolvedValue(product);
    productMock.update.mockResolvedValue({ ...product, name: 'Nuevo' });

    const result = await service.update(product.id, { name: 'Nuevo' } as any);

    expect(productMock.update).toHaveBeenCalledWith({
      where: { id: product.id },
      data: { name: 'Nuevo' },
    });
    expect(result).toEqual({ ...product, name: 'Nuevo' });
  });

  it('update lanza NOT_FOUND si el producto no existe', async () => {
    productMock.findUnique.mockResolvedValue(null);

    await expectRpcError(
      service.update('product-id', { name: 'Nuevo' } as any),
      HttpStatus.NOT_FOUND,
      'Product #product-id not found',
    );
    expect(productMock.update).not.toHaveBeenCalled();
  });

  it('remove elimina un producto existente', async () => {
    productMock.findUnique.mockResolvedValue(product);
    productMock.delete.mockResolvedValue(product);

    await expect(service.remove(product.id)).resolves.toBe(product);
    expect(productMock.delete).toHaveBeenCalledWith({
      where: { id: product.id },
    });
  });

  it('remove lanza NOT_FOUND si el producto no existe', async () => {
    productMock.findUnique.mockResolvedValue(null);

    await expectRpcError(
      service.remove('product-id'),
      HttpStatus.NOT_FOUND,
      'Product #product-id not found',
    );
    expect(productMock.delete).not.toHaveBeenCalled();
  });

  it('validateProducts deduplica los IDs y devuelve los productos disponibles', async () => {
    productMock.findMany.mockResolvedValue([product]);

    const result = await service.validateProducts([product.id, product.id]);

    expect(productMock.findMany).toHaveBeenCalledWith({
      where: { id: { in: [product.id] }, available: true },
    });
    expect(result).toEqual([product]);
  });

  it('validateProducts lanza NOT_FOUND si falta algún producto o no está disponible', async () => {
    productMock.findMany.mockResolvedValue([]);

    await expectRpcError(
      service.validateProducts(['product-1', 'product-2']),
      HttpStatus.NOT_FOUND,
      'Some products are not available',
    );
  });
});
