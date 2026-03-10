export interface OrderWithProducts {
  OrderItem: {
    product: string;
    quantity: number;
    productId: number;
    price: number;
  }[];
  id: string;
  totalAmount: number;
  totalItems: number;
  status: string;
  paid: boolean;
  createdAt: Date;
  updatedAt: Date;
}
