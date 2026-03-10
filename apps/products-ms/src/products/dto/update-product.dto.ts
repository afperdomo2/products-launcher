import { PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
} from 'class-validator';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @IsPositive()
  @IsNumber()
  @IsNotEmpty()
  readonly id: number;

  @IsOptional()
  @IsBoolean()
  readonly available?: boolean;
}
