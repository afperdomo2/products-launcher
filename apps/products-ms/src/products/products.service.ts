import { HttpStatus, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaClient } from '@prisma/products-client';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

const SEED_PRODUCTS: CreateProductDto[] = [
  {
    name: 'Laptop Gaming Pro 15"',
    description: 'Laptop 15.6", 16GB RAM, 512GB SSD, RTX 3060',
    price: 15000,
    stock: 10,
  },
  {
    name: 'Mouse Inalámbrico Ergonómico',
    description:
      'Mouse inalámbrico con tecnología Bluetooth 5.0, batería recargable',
    price: 450,
    stock: 25,
  },
  {
    name: 'Teclado Mecánico RGB',
    description:
      'Teclado mecánico con switches blue, retroiluminación RGB personalizable',
    price: 850,
    stock: 15,
  },
  {
    name: 'Monitor 27" 4K UHD',
    description: 'Monitor UHD IPS 60Hz, puertos HDMI y DisplayPort',
    price: 4500,
    stock: 8,
  },
  {
    name: 'Auriculares Bluetooth Premium',
    description: 'Auriculares con cancelación activa de ruido, 30h batería',
    price: 1200,
    stock: 20,
  },
  {
    name: 'Webcam HD 1080p',
    description: 'Cámara web Full HD con micrófono incorporado y autofocus',
    price: 650,
    stock: 30,
  },
  {
    name: 'Disco SSD NVMe 1TB',
    description: 'SSD NVMe M.2, lectura 3500MB/s, escritura 3000MB/s',
    price: 1800,
    stock: 12,
  },
  {
    name: 'Tarjeta Gráfica RTX 4060',
    description: '8GB VRAM, ray tracing, DLSS 3.0',
    price: 8500,
    stock: 5,
  },
  {
    name: 'Memoria RAM DDR4 16GB',
    description: 'DDR4 3200MHz, latencia CL16, iluminación RGB',
    price: 950,
    stock: 18,
  },
  {
    name: 'Fuente de Poder 750W 80+ Gold',
    description: 'Fuente modular con certificación 80+ Gold, ventiladores FDB',
    price: 1650,
    stock: 10,
  },
  {
    name: 'Gabinete Gaming ATX',
    description: 'Gabinete tempered glass, RGB, soporte water cooling',
    price: 1350,
    stock: 12,
  },
  {
    name: 'Refrigeración Líquida 240mm',
    description: 'Sistema de refrigeración líquida 240mm, RGB',
    price: 1950,
    stock: 8,
  },
  {
    name: 'Mouse Pad XXL 90x40cm',
    description: 'Mouse pad extendido, superficie de tela premium',
    price: 250,
    stock: 40,
  },
  {
    name: 'Hub USB 7 Puertos',
    description: 'Hub USB 3.0 con alimentación externa',
    price: 350,
    stock: 25,
  },
  {
    name: 'Cables HDMI 2.1 3m',
    description: 'Cable HDMI 8K, ancho de banda 48Gbps',
    price: 180,
    stock: 50,
  },
  {
    name: 'Adaptador USB-C a HDMI',
    description: 'Adaptador USB-C a HDMI 4K@60Hz, plug and play',
    price: 220,
    stock: 35,
  },
  {
    name: 'Disco Externo 2TB',
    description: 'Disco duro externo USB 3.0, portable y resistente',
    price: 950,
    stock: 15,
  },
  {
    name: 'Tarjeta de Sonido Externa',
    description: 'Tarjeta de sonido USB 7.1 canales, DAC premium',
    price: 550,
    stock: 20,
  },
  {
    name: 'Micrófono USB Streaming',
    description: 'Micrófono condensador USB, filtro pop incluido',
    price: 780,
    stock: 12,
  },
  {
    name: 'Brazo Micrófono Articulado',
    description: 'Brazo articulado para micrófono, instalación escritorio',
    price: 420,
    stock: 18,
  },
  {
    name: 'Luz Anillo LED 12"',
    description: 'Luz ring light LED con trípode, control remoto',
    price: 480,
    stock: 22,
  },
  {
    name: 'Cámara de Seguridad IP',
    description: 'Cámara WiFi 1080p, visión nocturna, detección movimiento',
    price: 650,
    stock: 10,
  },
  {
    name: 'Router WiFi 6 AX3000',
    description: 'Router WiFi 6, doble banda, 4 antenas, MU-MIMO',
    price: 1450,
    stock: 8,
  },
  {
    name: 'Switch Ethernet 8 Puertos',
    description: 'Switch gigabit 8 puertos, gestión QoS',
    price: 550,
    stock: 15,
  },
  {
    name: 'Cable Ethernet Cat8 5m',
    description: 'Cable ethernet plano CAT8, 40Gbps, compatibilidad backward',
    price: 150,
    stock: 60,
  },
  {
    name: 'Tablet 10.5" 128GB',
    description: 'Tablet Android 11, pantalla AMOLED, batería 7000mAh',
    price: 3200,
    stock: 7,
  },
  {
    name: 'Funda Tablet Resistente',
    description: 'Funda protectora con teclado Bluetooth, resistente impactos',
    price: 650,
    stock: 20,
  },
  {
    name: 'Stylus Pen Táctil',
    description: 'Lápiz óptico activo, 4096 niveles presión',
    price: 280,
    stock: 30,
  },
  {
    name: 'Power Bank 20000mAh',
    description: 'Carga rápida 65W, salida USB-C y USB-A',
    price: 850,
    stock: 15,
  },
  {
    name: 'Cargador Inalámbrico 3 en 1',
    description: 'Cargador Qi para móvil, smartwatch y audífonos',
    price: 550,
    stock: 25,
  },
];

@Injectable()
export class ProductsService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger('ProductsService');

  async onModuleInit() {
    await this.$connect();
    this.logger.log('💎 Connected to the database');
    await this.seedProducts();
  }

  private async seedProducts() {
    const count = await this.product.count();
    if (count > 0) {
      this.logger.log(`Database already has ${count} products, skipping seed`);
      return;
    }

    this.logger.log('Seeding initial products...');
    await this.product.createMany({ data: SEED_PRODUCTS });
    this.logger.log(`✅ Seeded ${SEED_PRODUCTS.length} products`);
  }

  create(createProduct: CreateProductDto) {
    return this.product.create({ data: createProduct });
  }

  async findAll(pagination: PaginationDto) {
    const { limit, page } = pagination;

    const totalRows = await this.product.count();
    const totalPages = Math.ceil(totalRows / limit);

    const data = await this.product.findMany({
      take: limit,
      skip: (page - 1) * limit,
      orderBy: [{ available: 'desc' }, { id: 'desc' }],
    });
    return {
      meta: { page, totalRows, totalPages },
      data,
    };
  }

  async findOne(id: number) {
    const product = await this.product.findUnique({
      where: { id, available: true },
    });
    if (!product) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Product #${id} not found`,
      });
    }
    return product;
  }

  async update(id: number, data: Omit<UpdateProductDto, 'id'>) {
    const product = await this.product.findUnique({
      where: { id },
    });
    if (!product) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Product #${id} not found`,
      });
    }
    return this.product.update({ where: { id }, data });
  }

  async remove(id: number) {
    const product = await this.product.findUnique({
      where: { id },
    });
    if (!product) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Product #${id} not found`,
      });
    }
    return this.product.delete({ where: { id } });
  }

  async validateProducts(ids: number[]) {
    ids = [...new Set(ids)];
    const products = await this.product.findMany({
      where: { id: { in: ids }, available: true },
    });
    if (products.length !== ids.length) {
      throw new RpcException({
        statusCode: HttpStatus.NOT_FOUND,
        message: 'Some products are not available',
      });
    }
    return products;
  }
}
