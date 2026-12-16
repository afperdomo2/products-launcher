import { ApiProperty } from '@nestjs/swagger';

export class PaginationMetaDto {
  @ApiProperty({
    description: 'Página actual',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Cantidad total de registros',
    example: 42,
  })
  totalRows: number;

  @ApiProperty({
    description: 'Cantidad total de páginas',
    example: 5,
  })
  totalPages: number;
}
