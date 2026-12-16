export class Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  available: boolean;
  deletedAt?: Date;
}
