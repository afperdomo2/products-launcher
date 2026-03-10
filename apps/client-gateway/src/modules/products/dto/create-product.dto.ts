import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({
    description: 'Product name',
    example: 'Iphone 15 pro max',
  })
  @IsString({ message: 'El nombre debe ser un texto válido' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  readonly name: string;

  @ApiProperty({
    description: 'Product description',
    example: 'The best phone in the market',
  })
  @IsString({ message: 'La descripción debe ser un texto válido' })
  @IsNotEmpty({ message: 'La descripción es obligatoria' })
  readonly description: string;

  @ApiProperty({
    description: 'Product price',
    example: 999.99,
  })
  @IsNumber(
    { maxDecimalPlaces: 4 },
    { message: 'El precio debe ser un número válido' },
  )
  @IsPositive({ message: 'El precio debe ser mayor a 0' })
  @IsNotEmpty({ message: 'El precio es obligatorio' })
  readonly price: number;

  @ApiProperty({
    description: 'Product stock',
    example: 100,
  })
  @IsNumber({}, { message: 'El stock debe ser un número válido' })
  @Min(0, { message: 'El stock no puede ser menor a 0' })
  @IsNotEmpty({ message: 'El stock es obligatorio' })
  readonly stock: number;
}
