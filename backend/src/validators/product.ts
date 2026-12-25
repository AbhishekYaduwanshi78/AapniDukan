import { z } from 'zod';

export const productFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['relevance', 'price_asc', 'price_desc', 'rating_desc', 'newest']).default('relevance'),
  category: z.string().uuid().optional(),
  brand: z.string().uuid().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  rating: z.coerce.number().min(1).max(5).optional(),
  discount: z.coerce.number().min(0).max(100).optional(),
  inStock: z.coerce.boolean().optional(),
  deliveryOption: z.string().optional(),
  search: z.string().max(200).optional(),
});

export const createProductSchema = z.object({
  categoryId: z.string().uuid('Invalid category ID'),
  brandId: z.string().uuid('Invalid brand ID').optional(),
  name: z.string().min(3, 'Name must be at least 3 characters').max(500),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  shortDescription: z.string().max(500).optional(),
  sku: z.string().min(3, 'SKU must be at least 3 characters').max(100),
  price: z.number().positive('Price must be positive'),
  compareAtPrice: z.number().positive().optional(),
  costPrice: z.number().positive().optional(),
  stock: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(10),
  weight: z.number().positive().optional(),
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
  }).optional(),
  attributes: z.record(z.string(), z.string()).default({}),
  images: z.array(z.string().url('Invalid image URL')).min(1, 'At least one image is required').max(10),
  isFeatured: z.boolean().default(false),
  isDealOfDay: z.boolean().default(false),
  metaTitle: z.string().max(60).optional(),
  metaDescription: z.string().max(160).optional(),
  metaKeywords: z.array(z.string()).optional(),
});

export const updateProductSchema = createProductSchema.partial().omit({ sku: true });

export const createVariantSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  sku: z.string().min(3, 'SKU must be at least 3 characters').max(100),
  name: z.string().min(1, 'Name is required').max(255),
  attributes: z.record(z.string(), z.string()).default({}),
  price: z.number().positive('Price must be positive'),
  compareAtPrice: z.number().positive().optional(),
  costPrice: z.number().positive().optional(),
  stock: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(10),
  weight: z.number().positive().optional(),
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
  }).optional(),
  images: z.array(z.string().url('Invalid image URL')).max(10).default([]),
  isDefault: z.boolean().default(false),
});

export const updateVariantSchema = createVariantSchema.partial().omit({ productId: true, sku: true });

export const createCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  slug: z.string().min(2, 'Slug must be at least 2 characters').max(255).regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  description: z.string().optional(),
  image: z.string().url('Invalid image URL').optional(),
  parentId: z.string().uuid('Invalid parent category ID').optional(),
  sortOrder: z.number().int().default(0),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createBrandSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  slug: z.string().min(2, 'Slug must be at least 2 characters').max(255).regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  logo: z.string().url('Invalid logo URL').optional(),
  description: z.string().optional(),
});

export const updateBrandSchema = createBrandSchema.partial();

export const reviewSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  variantId: z.string().uuid('Invalid variant ID').optional(),
  orderId: z.string().uuid('Invalid order ID').optional(),
  rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
  title: z.string().max(255).optional(),
  comment: z.string().max(2000).optional(),
  images: z.array(z.string().url('Invalid image URL')).max(5).default([]),
});