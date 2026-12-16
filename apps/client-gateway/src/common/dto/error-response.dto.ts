import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({
    description: 'Código de estado HTTP del error',
    example: 400,
  })
  statusCode: number;

  @ApiProperty({
    description:
      'Mensaje descriptivo del error. En errores de validación puede ser un arreglo de mensajes.',
    example: 'Producto no encontrado',
  })
  message: string;
}
