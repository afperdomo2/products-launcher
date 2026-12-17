export type Role = 'ADMIN' | 'CUSTOMER';
export type AvatarStatus = 'PROCESSING' | 'READY';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl?: string | null;
  avatarStatus?: AvatarStatus | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PresignedAvatarDto {
  fileName: string;
  contentType: string;
}

export interface PresignedAvatarResponse {
  avatarId: string;
  fileKey: string;
  uploadUrl: string;
}

export interface ConfirmAvatarDto {
  avatarId: string;
  fileKey: string;
}

export interface CreateUserDto {
  name: string;
  email: string;
  password: string;
  role?: Role;
}

export interface UpdateUserDto {
  name?: string;
  email?: string;
  role?: Role;
}

export interface UpdateProfileDto {
  name?: string;
  email?: string;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export interface UserFormPayload {
  name: string;
  email: string;
  password?: string;
  role?: Role;
}

export interface AuthResponse {
  user: User;
}

export interface Product {
  id: string;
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

export interface Favorite {
  id: string;
  productId: string;
  createdAt: string;
  product: Product;
}

export type OrderStatus = 'PENDING' | 'PAID' | 'DELIVERED' | 'CANCELLED';

export interface OrderItem {
  productId: string;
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
  productId: string;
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
