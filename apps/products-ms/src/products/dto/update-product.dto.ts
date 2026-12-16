import { PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto';
import { IsBoolean, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @IsUUID('7')
  @IsNotEmpty()
  readonly id: string;

  @IsOptional()
  @IsBoolean()
  readonly available?: boolean;
}
