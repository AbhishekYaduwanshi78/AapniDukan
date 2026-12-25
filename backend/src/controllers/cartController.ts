import { Request, Response } from 'express';
import { randomUUID as uuidv4 } from 'node:crypto';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const result = await pool.query(
    `SELECT 
      ci.id as cart_item_id, ci.quantity, ci.created_at,
      pv.id as variant_id, pv.sku, pv.name as variant_name, pv.price, pv.compare_at_price, pv.stock, pv.images, pv.attributes,
      p.id as product_id, p.name as product_name, p.slug as product_slug, p.short_description,
      c.name as category_name, b.name as brand_name
    FROM cart_items ci
    JOIN product_variants pv ON pv.id = ci.variant_id
    JOIN products p ON p.id = pv.product_id
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE ci.user_id = $1 AND p.status = 'active' AND pv.is_active = TRUE
    ORDER BY ci.created_at DESC`,
    [userId]
  );

  const items = result.rows.map(row => ({
    cartItemId: row.cart_item_id,
    quantity: row.quantity,
    variant: {
      id: row.variant_id,
      sku: row.sku,
      name: row.variant_name,
      price: parseFloat(row.price),
      compareAtPrice: row.compare_at_price ? parseFloat(row.compare_at_price) : null,
      stock: row.stock,
      images: row.images || [],
      attributes: row.attributes || {},
    },
    product: {
      id: row.product_id,
      name: row.product_name,
      slug: row.product_slug,
      shortDescription: row.short_description,
      category: row.category_name,
      brand: row.brand_name,
    },
    subtotal: parseFloat(row.price) * row.quantity,
    discount: row.compare_at_price 
      ? (parseFloat(row.compare_at_price) - parseFloat(row.price)) * row.quantity 
      : 0,
  }));

  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const discount = items.reduce((sum, item) => sum + item.discount, 0);
  const shippingCharges = subtotal >= 500 ? 0 : 40;
  const tax = Math.round(subtotal * 0.18);
  const total = subtotal - discount + shippingCharges + tax;

  res.json({
    success: true,
    data: {
      items,
      summary: {
        subtotal,
        discount,
        shippingCharges,
        tax,
        total,
      },
    },
  });
});

export const addToCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { variantId, quantity = 1 } = req.body;

  const variantResult = await pool.query(
    `SELECT pv.*, p.status as product_status 
     FROM product_variants pv 
     JOIN products p ON p.id = pv.product_id 
     WHERE pv.id = $1`,
    [variantId]
  );

  if (variantResult.rows.length === 0) {
    throw new AppError('Product variant not found', 404);
  }

  const variant = variantResult.rows[0];

  if (variant.product_status !== 'active' || !variant.is_active) {
    throw new AppError('Product is not available', 400);
  }

  if (variant.stock < quantity) {
    throw new AppError('Insufficient stock', 400);
  }

  const existingResult = await pool.query(
    'SELECT * FROM cart_items WHERE user_id = $1 AND variant_id = $2',
    [userId, variantId]
  );

  if (existingResult.rows.length > 0) {
    const newQuantity = existingResult.rows[0].quantity + quantity;
    
    if (variant.stock < newQuantity) {
      throw new AppError('Insufficient stock', 400);
    }

    await pool.query(
      'UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE user_id = $2 AND variant_id = $3',
      [newQuantity, userId, variantId]
    );
  } else {
    await pool.query(
      'INSERT INTO cart_items (id, user_id, variant_id, quantity) VALUES ($1, $2, $3, $4)',
      [uuidv4(), userId, variantId, quantity]
    );
  }

  res.json({ success: true, message: 'Added to cart' });
});

export const updateCartItem = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { cartItemId } = req.params;
  const { quantity } = req.body;

  const cartItemResult = await pool.query(
    `SELECT ci.*, pv.stock 
     FROM cart_items ci 
     JOIN product_variants pv ON pv.id = ci.variant_id 
     WHERE ci.id = $1 AND ci.user_id = $2`,
    [cartItemId, userId]
  );

  if (cartItemResult.rows.length === 0) {
    throw new AppError('Cart item not found', 404);
  }

  const cartItem = cartItemResult.rows[0];

  if (cartItem.stock < quantity) {
    throw new AppError('Insufficient stock', 400);
  }

  await pool.query(
    'UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2',
    [quantity, cartItemId]
  );

  res.json({ success: true, message: 'Cart updated' });
});

export const removeFromCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { cartItemId } = req.params;

  const result = await pool.query(
    'DELETE FROM cart_items WHERE id = $1 AND user_id = $2 RETURNING id',
    [cartItemId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Cart item not found', 404);
  }

  res.json({ success: true, message: 'Removed from cart' });
});

export const clearCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  await pool.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);

  res.json({ success: true, message: 'Cart cleared' });
});

export const moveToWishlist = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { cartItemId } = req.params;

  const cartItemResult = await pool.query(
    `SELECT ci.variant_id, pv.product_id 
     FROM cart_items ci 
     JOIN product_variants pv ON pv.id = ci.variant_id 
     WHERE ci.id = $1 AND ci.user_id = $2`,
    [cartItemId, userId]
  );

  if (cartItemResult.rows.length === 0) {
    throw new AppError('Cart item not found', 404);
  }

  const { variant_id, product_id } = cartItemResult.rows[0];

  await pool.query(
    `INSERT INTO wishlist_items (id, user_id, product_id, variant_id) 
     VALUES ($1, $2, $3, $4) 
     ON CONFLICT (user_id, product_id, variant_id) DO NOTHING`,
    [uuidv4(), userId, product_id, variant_id]
  );

  await pool.query('DELETE FROM cart_items WHERE id = $1', [cartItemId]);

  res.json({ success: true, message: 'Moved to wishlist' });
});