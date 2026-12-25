import { Request, Response } from 'express';
import { randomUUID as uuidv4 } from 'node:crypto';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getWishlist = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const result = await pool.query(
    `SELECT 
      wi.id as wishlist_item_id, wi.created_at,
      p.id as product_id, p.name, p.slug, p.short_description, p.sku, p.is_featured, p.is_deal_of_day,
      pv.id as variant_id, pv.name as variant_name, pv.price, pv.compare_at_price, pv.stock, pv.images, pv.attributes,
      c.name as category_name, b.name as brand_name
    FROM wishlist_items wi
    JOIN products p ON p.id = wi.product_id
    LEFT JOIN product_variants pv ON pv.id = wi.variant_id AND pv.is_active = TRUE
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE wi.user_id = $1 AND p.status = 'active'
    ORDER BY wi.created_at DESC`,
    [userId]
  );

  const items = result.rows.map(row => ({
    wishlistItemId: row.wishlist_item_id,
    product: {
      id: row.product_id,
      name: row.name,
      slug: row.slug,
      shortDescription: row.short_description,
      sku: row.sku,
      isFeatured: row.is_featured,
      isDealOfDay: row.is_deal_of_day,
      category: row.category_name,
      brand: row.brand_name,
    },
    variant: row.variant_id ? {
      id: row.variant_id,
      name: row.variant_name,
      price: parseFloat(row.price),
      compareAtPrice: row.compare_at_price ? parseFloat(row.compare_at_price) : null,
      stock: row.stock,
      images: row.images || [],
      attributes: row.attributes || {},
      discountPercent: row.compare_at_price && row.price 
        ? Math.round(((parseFloat(row.compare_at_price) - parseFloat(row.price)) / parseFloat(row.compare_at_price)) * 100)
        : 0,
    } : null,
  }));

  res.json({ success: true, data: { items } });
});

export const addToWishlist = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { productId, variantId } = req.body;

  const productResult = await pool.query('SELECT id FROM products WHERE id = $1 AND status = \'active\'', [productId]);
  
  if (productResult.rows.length === 0) {
    throw new AppError('Product not found', 404);
  }

  let finalVariantId = variantId;
  
  if (!finalVariantId) {
    const variantResult = await pool.query(
      'SELECT id FROM product_variants WHERE product_id = $1 AND is_active = TRUE ORDER BY is_default DESC, price ASC LIMIT 1',
      [productId]
    );
    if (variantResult.rows.length > 0) {
      finalVariantId = variantResult.rows[0].id;
    }
  }

  await pool.query(
    `INSERT INTO wishlist_items (id, user_id, product_id, variant_id) 
     VALUES ($1, $2, $3, $4) 
     ON CONFLICT (user_id, product_id, variant_id) DO NOTHING`,
    [uuidv4(), userId, productId, finalVariantId]
  );

  res.json({ success: true, message: 'Added to wishlist' });
});

export const removeFromWishlist = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { wishlistItemId } = req.params;

  const result = await pool.query(
    'DELETE FROM wishlist_items WHERE id = $1 AND user_id = $2 RETURNING id',
    [wishlistItemId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Wishlist item not found', 404);
  }

  res.json({ success: true, message: 'Removed from wishlist' });
});

export const moveToCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { wishlistItemId } = req.params;

  const wishlistResult = await pool.query(
    `SELECT wi.*, pv.stock 
     FROM wishlist_items wi 
     LEFT JOIN product_variants pv ON pv.id = wi.variant_id 
     WHERE wi.id = $1 AND wi.user_id = $2`,
    [wishlistItemId, userId]
  );

  if (wishlistResult.rows.length === 0) {
    throw new AppError('Wishlist item not found', 404);
  }

  const item = wishlistResult.rows[0];

  if (item.variant_id && item.stock !== null && item.stock <= 0) {
    throw new AppError('Product is out of stock', 400);
  }

  await pool.query(
    `INSERT INTO cart_items (id, user_id, variant_id, quantity) 
     VALUES ($1, $2, $3, 1) 
     ON CONFLICT (user_id, variant_id) DO UPDATE SET quantity = cart_items.quantity + 1, updated_at = NOW()`,
    [uuidv4(), userId, item.variant_id]
  );

  await pool.query('DELETE FROM wishlist_items WHERE id = $1', [wishlistItemId]);

  res.json({ success: true, message: 'Moved to cart' });
});

export const clearWishlist = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  await pool.query('DELETE FROM wishlist_items WHERE user_id = $1', [userId]);

  res.json({ success: true, message: 'Wishlist cleared' });
});