import { z } from 'zod';

export const addToCartSchema = z.object({
  variantId: z.string().uuid('Invalid variant ID'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(99, 'Quantity cannot exceed 99'),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(99, 'Quantity cannot exceed 99'),
});

export const checkoutSchema = z.object({
  addressId: z.string().uuid('Invalid address ID'),
  paymentMethod: z.enum(['upi', 'card', 'netbanking', 'cod', 'wallet']),
  couponCode: z.string().max(50).optional(),
  notes: z.string().max(500).optional(),
  saveAddress: z.boolean().default(false),
});

export const addressSchema = z.object({
  type: z.enum(['billing', 'shipping']).default('shipping'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian phone number'),
  addressLine1: z.string().min(5, 'Address line 1 must be at least 5 characters').max(500),
  addressLine2: z.string().max(500).optional(),
  city: z.string().min(2, 'City must be at least 2 characters').max(100),
  state: z.string().min(2, 'State must be at least 2 characters').max(100),
  pincode: z.string().regex(/^\d{6}$/, 'Invalid pincode (6 digits)'),
  country: z.string().default('India'),
  landmark: z.string().max(255).optional(),
  isDefault: z.boolean().default(false),
});

export const updateAddressSchema = addressSchema.partial();

export const cancelOrderSchema = z.object({
  reason: z.string().min(10, 'Reason must be at least 10 characters').max(500),
});

export const returnOrderSchema = z.object({
  orderItemId: z.string().uuid('Invalid order item ID'),
  reason: z.string().min(10, 'Reason must be at least 10 characters').max(500),
  images: z.array(z.string().url('Invalid image URL')).max(5).default([]),
});

export const orderFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.enum(['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export const paymentSchema = z.object({
  orderId: z.string().uuid('Invalid order ID'),
  method: z.enum(['upi', 'card', 'netbanking', 'cod', 'wallet']),
  amount: z.number().positive('Amount must be positive'),
  transactionId: z.string().optional(),
  gatewayResponse: z.record(z.string(), z.any()).optional(),
});