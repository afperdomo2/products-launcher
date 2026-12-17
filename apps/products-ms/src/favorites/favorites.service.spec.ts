import { HttpStatus } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';

import { FavoritesService } from './favorites.service';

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

describe('FavoritesService', () => {
  let service: FavoritesService;
  let favoriteMock: Record<string, jest.Mock>;
  let productMock: Record<string, jest.Mock>;

  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const product = { id: 'product-1', name: 'Producto', price: 10 };
  const favorite = {
    id: 'favorite-1',
    productId: 'product-1',
    createdAt,
    Product: product,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new FavoritesService();
    favoriteMock = {
      count: jest.fn(),
      findMany: jest.fn(),
      upsert: jest.fn(),
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    };
    productMock = { findUnique: jest.fn(), findMany: jest.fn() };
    Object.defineProperty(service, 'favorite', {
      value: favoriteMock,
      configurable: true,
    });
    Object.defineProperty(service, 'product', {
      value: productMock,
      configurable: true,
    });
  });

  it('findAll pagina los favoritos del usuario y aplana el producto', async () => {
    favoriteMock.count.mockResolvedValue(11);
    favoriteMock.findMany.mockResolvedValue([favorite]);

    const result = await service.findAll({
      page: 1,
      limit: 10,
      userId: 'user-1',
    } as any);

    expect(favoriteMock.count).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    });
    expect(favoriteMock.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      take: 10,
      skip: 0,
      orderBy: { createdAt: 'desc' },
      include: { Product: true },
    });
    expect(result).toEqual({
      meta: { page: 1, totalRows: 11, totalPages: 2 },
      data: [{ id: 'favorite-1', productId: 'product-1', createdAt, product }],
    });
  });

  it('findIds devuelve solo los IDs de producto del usuario', async () => {
    favoriteMock.findMany.mockResolvedValue([
      { productId: 'product-1' },
      { productId: 'product-2' },
    ]);

    const result = await service.findIds('user-1');

    expect(favoriteMock.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      select: { productId: true },
    });
    expect(result).toEqual(['product-1', 'product-2']);
  });

  it('add lanza NOT_FOUND si el producto no existe', async () => {
    productMock.findUnique.mockResolvedValue(null);

    await expectRpcError(
      service.add({ userId: 'user-1', productId: 'product-1' } as any),
      HttpStatus.NOT_FOUND,
      'Product #product-1 not found',
    );
    expect(favoriteMock.upsert).not.toHaveBeenCalled();
  });

  it('add hace upsert idempotente del favorito', async () => {
    productMock.findUnique.mockResolvedValue(product);
    favoriteMock.upsert.mockResolvedValue({ id: 'favorite-1' });

    const result = await service.add({
      userId: 'user-1',
      productId: 'product-1',
    } as any);

    expect(favoriteMock.upsert).toHaveBeenCalledWith({
      where: { userId_productId: { userId: 'user-1', productId: 'product-1' } },
      update: {},
      create: { userId: 'user-1', productId: 'product-1' },
    });
    expect(result).toEqual({ id: 'favorite-1' });
  });

  it('remove devuelve removed true si borró el favorito', async () => {
    favoriteMock.deleteMany.mockResolvedValue({ count: 1 });

    await expect(service.remove('user-1', 'product-1')).resolves.toEqual({
      removed: true,
    });
    expect(favoriteMock.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', productId: 'product-1' },
    });
  });

  it('remove devuelve removed false si el favorito no existía', async () => {
    favoriteMock.deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.remove('user-1', 'product-1')).resolves.toEqual({
      removed: false,
    });
  });

  it('merge deduplica IDs, inserta solo productos disponibles y devuelve los IDs finales', async () => {
    productMock.findMany.mockResolvedValue([{ id: 'product-1' }]);
    favoriteMock.createMany.mockResolvedValue({ count: 1 });
    favoriteMock.findMany.mockResolvedValue([{ productId: 'product-1' }]);

    const result = await service.merge('user-1', [
      'product-1',
      'product-1',
      'product-2',
    ]);

    expect(productMock.findMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['product-1', 'product-2'] },
        available: true,
      },
      select: { id: true },
    });
    expect(favoriteMock.createMany).toHaveBeenCalledWith({
      data: [{ userId: 'user-1', productId: 'product-1' }],
      skipDuplicates: true,
    });
    expect(result).toEqual(['product-1']);
  });

  it('merge no llama createMany si ningún producto está disponible', async () => {
    productMock.findMany.mockResolvedValue([]);
    favoriteMock.findMany.mockResolvedValue([{ productId: 'existing' }]);

    const result = await service.merge('user-1', ['missing']);

    expect(favoriteMock.createMany).not.toHaveBeenCalled();
    expect(favoriteMock.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      select: { productId: true },
    });
    expect(result).toEqual(['existing']);
  });
});
