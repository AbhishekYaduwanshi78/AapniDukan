import { Request, Response } from 'express';
import { randomUUID as uuidv4 } from 'node:crypto';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getSellerProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const result = await pool.query(
    `SELECT s.*, u.name, u.email, u.phone
     FROM sellers s
     JOIN users u ON u.id = s.user_id
     WHERE s.user_id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }

  res.json({ success: true, data: { seller: result.rows[0] } });
});

export const updateSellerProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { businessName, businessEmail, businessPhone, gstin, panNumber, bankAccountNumber, bankIfsc, bankAccountHolderName } = req.body;

  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  const fields = { business_name: businessName, business_email: businessEmail, business_phone: businessPhone, gstin, pan_number: panNumber, bank_account_number: bankAccountNumber, bank_ifsc: bankIfsc, bank_account_holder_name: bankAccountHolderName };
  
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      updates.push(`${key} = $${paramCount++}`);
      values.push(value);
    }
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push(`updated_at = NOW()`);
  values.push(userId);

  const result = await pool.query(`UPDATE sellers SET ${updates.join(', ')} WHERE user_id = $${paramCount} RETURNING *`, values);

  if (result.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }

  res.json({ success: true, message: 'Profile updated', data: { seller: result.rows[0] } });
});

export const getSellerProducts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 20, status } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const sellerResult = await pool.query('SELECT id FROM sellers WHERE user_id = $1', [userId]);
  if (sellerResult.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }
  const sellerId = sellerResult.rows[0].id;

  const conditions = ['p.seller_id = $1'];
  const params: any[] = [sellerId];
  let paramCount = 2;

  if (status) {
    conditions.push(`p.status = $${paramCount++}`);
    params.push(status);
  }

  const whereClause = conditions.join(' AND ');

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM products p WHERE ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT p.*, c.name as category_name, b.name as brand_name
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN brands b ON b.id = p.brand_id
     WHERE ${whereClause}
     ORDER BY p.created_at DESC
     LIMIT $${paramCount++} OFFSET $${paramCount++}`,
    [...params, Number(limit), offset]
  );

  res.json({
    success: true,
    data: { products: result.rows },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const createSellerProduct = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const {
    categoryId, brandId, name, description, shortDescription, sku,
    price, compareAtPrice, costPrice, stock, lowStockThreshold,
    weight, dimensions, attributes, images, isFeatured, isDealOfDay,
    metaTitle, metaDescription, metaKeywords
  } = req.body;

  const sellerResult = await pool.query('SELECT id, status FROM sellers WHERE user_id = $1', [userId]);
  if (sellerResult.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }
  if (sellerResult.rows[0].status !== 'approved') {
    throw new AppError('Seller account not approved', 403);
  }
  const sellerId = sellerResult.rows[0].id;

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString(36);
  const productId = uuidv4();

  await pool.query(
    `INSERT INTO products (id, seller_id, category_id, brand_id, name, slug, description, short_description, sku, status, is_featured, is_deal_of_day, meta_title, meta_description, meta_keywords)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10, $11, $12, $13, $14)`,
    [productId, sellerId, categoryId, brandId, name, slug, description, shortDescription, sku, isFeatured, isDealOfDay, metaTitle, metaDescription, metaKeywords]
  );

  const variantId = uuidv4();
  const variantSku = `${sku}-DEFAULT`;
  await pool.query(
    `INSERT INTO product_variants (id, product_id, sku, name, attributes, price, compare_at_price, cost_price, stock, low_stock_threshold, weight, dimensions, images, is_default, is_active)
     VALUES ($1, $2, $3, 'Default', $4, $5, $6, $7, $8, $9, $10, $11, $12, TRUE, TRUE)`,
    [variantId, productId, variantSku, attributes || {}, price, compareAtPrice, costPrice, stock, lowStockThreshold || 10, weight, dimensions, images || []]
  );

  for (let i = 0; i < (images?.length || 0); i++) {
    await pool.query(
      `INSERT INTO product_images (product_id, variant_id, url, sort_order, is_primary)
       VALUES ($1, $2, $3, $4, $5)`,
      [productId, variantId, images[i], i, i === 0]
    );
  }

  res.status(201).json({ success: true, message: 'Product created', data: { productId, variantId } });
});

export const updateSellerProduct = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const { name, description, shortDescription, price, compareAtPrice, stock, isFeatured, isDealOfDay, status, images } = req.body;

  const sellerResult = await pool.query('SELECT id FROM sellers WHERE user_id = $1', [userId]);
  if (sellerResult.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }
  const sellerId = sellerResult.rows[0].id;

  const productResult = await pool.query('SELECT * FROM products WHERE id = $1 AND seller_id = $2', [id, sellerId]);
  if (productResult.rows.length === 0) {
    throw new AppError('Product not found or unauthorized', 404);
  }

  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  const fields = { name, description, short_description: shortDescription, is_featured: isFeatured, is_deal_of_day: isDealOfDay, status };
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      updates.push(`${key} = $${paramCount++}`);
      values.push(value);
    }
  }

  if (updates.length > 0) {
    updates.push(`updated_at = NOW()`);
    values.push(id);
    await pool.query(`UPDATE products SET ${updates.join(', ')} WHERE id = $${paramCount}`, values);
  }

  if (price !== undefined || compareAtPrice !== undefined || stock !== undefined) {
    const variantUpdates: string[] = [];
    const variantValues: any[] = [];
    let variantParamCount = 1;

    if (price !== undefined) {
      variantUpdates.push(`price = $${variantParamCount++}`);
      variantValues.push(price);
    }
    if (compareAtPrice !== undefined) {
      variantUpdates.push(`compare_at_price = $${variantParamCount++}`);
      variantValues.push(compareAtPrice);
    }
    if (stock !== undefined) {
      variantUpdates.push(`stock = $${variantParamCount++}`);
      variantValues.push(stock);
    }

    if (variantUpdates.length > 0) {
      variantUpdates.push(`updated_at = NOW()`);
      variantValues.push(id);
      await pool.query(`UPDATE product_variants SET ${variantUpdates.join(', ')} WHERE product_id = $${variantParamCount} AND is_default = TRUE`, variantValues);
    }
  }

  if (images && images.length > 0) {
    await pool.query('DELETE FROM product_images WHERE product_id = $1', [id]);
    const variantResult = await pool.query('SELECT id FROM product_variants WHERE product_id = $1 AND is_default = TRUE', [id]);
    if (variantResult.rows.length > 0) {
      const variantId = variantResult.rows[0].id;
      for (let i = 0; i < images.length; i++) {
        await pool.query(
          `INSERT INTO product_images (product_id, variant_id, url, sort_order, is_primary)
           VALUES ($1, $2, $3, $4, $5)`,
          [id, variantId, images[i], i, i === 0]
        );
      }
    }
  }

  res.json({ success: true, message: 'Product updated' });
});

export const deleteSellerProduct = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const sellerResult = await pool.query('SELECT id FROM sellers WHERE user_id = $1', [userId]);
  if (sellerResult.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }
  const sellerId = sellerResult.rows[0].id;

  const result = await pool.query('DELETE FROM products WHERE id = $1 AND seller_id = $2 RETURNING id', [id, sellerId]);
  if (result.rows.length === 0) {
    throw new AppError('Product not found or unauthorized', 404);
  }

  res.json({ success: true, message: 'Product deleted' });
});

export const getSellerOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 20, status } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const sellerResult = await pool.query('SELECT id FROM sellers WHERE user_id = $1', [userId]);
  if (sellerResult.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }
  const sellerId = sellerResult.rows[0].id;

  const conditions = ['o.seller_id = $1'];
  const params: any[] = [sellerId];
  let paramCount = 2;

  if (status) {
    conditions.push(`o.status = $${paramCount++}`);
    params.push(status);
  }

  const whereClause = conditions.join(' AND ');

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM orders o WHERE ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT o.*, u.name as customer_name, u.email as customer_email, u.phone as customer_phone,
      json_agg(json_build_object(
        'id', oi.id, 'product_name', oi.product_name, 'variant_name', oi.variant_name,
        'sku', oi.sku, 'price', oi.price, 'quantity', oi.quantity, 'total', oi.total
      )) as items
    FROM orders o
    JOIN users u ON u.id = o.user_id
    LEFT JOIN order_items oi ON oi.order_id = o.id
    WHERE ${whereClause}
    GROUP BY o.id, u.name, u.email, u.phone
    ORDER BY o.created_at DESC
    LIMIT $${paramCount++} OFFSET $${paramCount++}`,
    [...params, Number(limit), offset]
  );

  res.json({
    success: true,
    data: { orders: result.rows.map(r => ({
      ...r,
      items: r.items[0]?.id ? r.items : [],
      subtotal: parseFloat(r.subtotal),
      total: parseFloat(r.total),
    })) },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const updateSellerOrderStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const { status, location } = req.body;

  const sellerResult = await pool.query('SELECT id FROM sellers WHERE user_id = $1', [userId]);
  if (sellerResult.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }
  const sellerId = sellerResult.rows[0].id;

  const validStatuses = ['confirmed', 'packed', 'shipped'];
  if (!validStatuses.includes(status)) {
    throw new AppError('Invalid status for seller', 400);
  }

  const orderResult = await pool.query('SELECT * FROM orders WHERE id = $1 AND seller_id = $2', [id, sellerId]);
  if (orderResult.rows.length === 0) {
    throw new AppError('Order not found or unauthorized', 404);
  }

  const order = orderResult.rows[0];
  const currentStatusIndex = validStatuses.indexOf(order.status);
  const newStatusIndex = validStatuses.indexOf(status);

  if (newStatusIndex <= currentStatusIndex) {
    throw new AppError('Cannot revert to previous status', 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query('UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2', [status, id]);

    await client.query(
      `INSERT INTO order_tracking (id, order_id, status, description, location, timestamp)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [uuidv4(), id, status, `Order ${status} by seller`, location || '']
    );

    await client.query('COMMIT');

    res.json({ success: true, message: 'Order status updated' });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

export const getSellerStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const sellerResult = await pool.query('SELECT id, commission_rate FROM sellers WHERE user_id = $1', [userId]);
  if (sellerResult.rows.length === 0) {
    throw new AppError('Seller profile not found', 404);
  }
  const seller = sellerResult.rows[0];
  const sellerId = seller.id;

  const [
    productsResult,
    ordersResult,
    revenueResult,
    pendingOrdersResult,
  ] = await Promise.all([
    pool.query('SELECT COUNT(*) as total FROM products WHERE seller_id = $1', [sellerId]),
    pool.query('SELECT COUNT(*) as total FROM orders WHERE seller_id = $1', [sellerId]),
    pool.query('SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE seller_id = $1 AND payment_status = \'paid\'', [sellerId]),
    pool.query('SELECT COUNT(*) as total FROM orders WHERE seller_id = $1 AND status IN (\'placed\', \'confirmed\', \'packed\')', [sellerId]),
  ]);

  const salesChartResult = await pool.query(
    `SELECT DATE_TRUNC('day', o.created_at) as date, COUNT(*) as orders, COALESCE(SUM(o.total), 0) as revenue
     FROM orders o
     WHERE o.seller_id = $1 AND o.payment_status = 'paid' AND o.created_at >= NOW() - INTERVAL '30 days'
     GROUP BY DATE_TRUNC('day', o.created_at)
     ORDER BY date`,
    [sellerId]
  );

  res.json({
    success: true,
    data: {
      stats: {
        totalProducts: parseInt(productsResult.rows[0].total),
        totalOrders: parseInt(ordersResult.rows[0].total),
        totalRevenue: parseFloat(revenueResult.rows[0].total),
        pendingOrders: parseInt(pendingOrdersResult.rows[0].total),
        commissionRate: parseFloat(seller.commission_rate),
      },
      charts: {
        sales: salesChartResult.rows.map(r => ({ date: r.date, orders: parseInt(r.orders), revenue: parseFloat(r.revenue) })),
      },
    },
  });
});