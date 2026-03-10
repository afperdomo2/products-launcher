export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  available: boolean;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductDto {
  name: string;
  description: string;
  price: number;
  stock: number;
}

export interface UpdateProductDto {
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
  available?: boolean;
}

export interface PaginationMeta {
  page: number;
  totalRows: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export type OrderStatus = 'PENDING' | 'PAID' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  productId: number;
  quantity: number;
  price: number;
  product?: string;
}

export interface PaidOrder {
  paymentId: string;
  totalPaid: number;
  currency: string;
}

export interface Order {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  totalItems: number;
  paid: boolean;
  createdAt: string;
  updatedAt: string;
  OrderItem?: OrderItem[];
  PaidOrder?: PaidOrder;
}

export interface CreateOrderItem {
  productId: number;
  quantity: number;
}

export interface CreateOrderDto {
  items: CreateOrderItem[];
}

export interface ApiError {
  message: string[];
  error: string;
  statusCode: number;
}

// ---------- Payments ----------

export interface PaymentItem {
  name: string;
  price: number;
  quantity: number;
}

export interface CreatePaymentOrderDto {
  orderId: string;
  currency: string;
  items: PaymentItem[];
}

export interface CreatePaymentOrderResponse {
  url: string;
}

export interface PaymentsApiError {
  statusCode: number;
  message: string;
}

export interface CapturePayerInfo {
  name: { given_name: string; surname: string };
  email_address: string;
  payer_id: string;
  address?: { country_code: string };
}

export interface CapturePaymentResponse {
  message: string;
  data: {
    orderId: string;
    status: string;
    payer: CapturePayerInfo;
  };
}
