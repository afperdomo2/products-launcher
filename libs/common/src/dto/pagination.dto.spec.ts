import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { PaginationDto } from './pagination.dto';

describe('PaginationDto', () => {
  it('usa page=1 y limit=10 por defecto', async () => {
    const dto = plainToInstance(PaginationDto, {});

    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('transforma strings numéricos a number y valida que sean positivos', async () => {
    const dto = plainToInstance(PaginationDto, { page: '2', limit: '25' });

    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(25);
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it('rechaza page o limit no positivos', async () => {
    const dto = plainToInstance(PaginationDto, { page: '0', limit: '-5' });

    const errors = await validate(dto);
    expect(errors.map((error) => error.property).sort()).toEqual([
      'limit',
      'page',
    ]);
  });
});
