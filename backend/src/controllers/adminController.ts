import { randomUUID } from 'node:crypto';
import { Request, Response } from 'express';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getDashboardStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const [
    usersResult,
    sellersResult,
    productsResult,
    ordersResult,
    revenueResult,
    pendingOrdersResult,
  ] = await Promise.all([
    pool.query('SELECT COUNT(*) as total FROM users WHERE role = \'user\''),
    pool.query('SELECT COUNT(*) as total FROM sellers WHERE status = \'approved\''),
    pool.query('SELECT COUNT(*) as total FROM products WHERE status = \'active\''),
    pool.query('SELECT COUNT(*) as total FROM orders'),
    pool.query('SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE payment_status = \'paid\''),
    pool.query('SELECT COUNT(*) as total FROM orders WHERE status IN (\'placed\', \'confirmed\', \'packed\')'),
  ]);

  const salesChartResult = await pool.query(
    `SELECT DATE_TRUNC('day', created_at) as date, COUNT(*) as orders, COALESCE(SUM(total), 0) as revenue
     FROM orders 
     WHERE created_at >= NOW() - INTERVAL '30 days' AND payment_status = 'paid'
     GROUP BY DATE_TRUNC('day', created_at)
     ORDER BY date`
  );

  const usersChartResult = await pool.query(
    `SELECT DATE_TRUNC('day', created_at) as date, COUNT(*) as users
     FROM users 
     WHERE role = 'user' AND created_at >= NOW() - INTERVAL '30 days'
     GROUP BY DATE_TRUNC('day', created_at)
     ORDER BY date`
  );

  const topCategoriesResult = await pool.query(
    `SELECT c.name, COUNT(oi.id) as order_count, COALESCE(SUM(oi.total), 0) as revenue
     FROM order_items oi
     JOIN products p ON p.id = (SELECT product_id FROM product_variants WHERE id = oi.variant_id)
     JOIN categories c ON c.id = p.category_id
     JOIN orders o ON o.id = oi.order_id
     WHERE o.payment_status = 'paid'
     GROUP BY c.id, c.name
     ORDER BY revenue DESC
     LIMIT 10`
  );

  const recentOrdersResult = await pool.query(
    `SELECT o.*, u.name as user_name, u.email as user_email
     FROM orders o
     JOIN users u ON u.id = o.user_id
     ORDER BY o.created_at DESC
     LIMIT 10`
  );

  res.json({
    success: true,
    data: {
      stats: {
        totalUsers: parseInt(usersResult.rows[0].total),
        totalSellers: parseInt(sellersResult.rows[0].total),
        totalProducts: parseInt(productsResult.rows[0].total),
        totalOrders: parseInt(ordersResult.rows[0].total),
        totalRevenue: parseFloat(revenueResult.rows[0].total),
        pendingOrders: parseInt(pendingOrdersResult.rows[0].total),
      },
      charts: {
        sales: salesChartResult.rows.map(r => ({ date: r.date, orders: parseInt(r.orders), revenue: parseFloat(r.revenue) })),
        users: usersChartResult.rows.map(r => ({ date: r.date, users: parseInt(r.users) })),
      },
      topCategories: topCategoriesResult.rows.map(r => ({ name: r.name, orderCount: parseInt(r.order_count), revenue: parseFloat(r.revenue) })),
      recentOrders: recentOrdersResult.rows.map(r => ({
        ...r,
        subtotal: parseFloat(r.subtotal),
        total: parseFloat(r.total),
      })),
    },
  });
});

export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, search, role, isActive } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const conditions: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  if (search) {
    conditions.push(`(name ILIKE $${paramCount} OR email ILIKE $${paramCount} OR phone ILIKE $${paramCount})`);
    params.push(`%${search}%`);
    paramCount++;
  }

  if (role) {
    conditions.push(`role = $${paramCount++}`);
    params.push(role);
  }

  if (isActive !== undefined) {
    conditions.push(`is_active = $${paramCount++}`);
    params.push(isActive === 'true');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM users ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT id, name, email, phone, role, is_verified, is_active, last_login_at, created_at
     FROM users ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${paramCount++} OFFSET $${paramCount++}`,
    [...params, Number(limit), offset]
  );

  res.json({
    success: true,
    data: { users: result.rows },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { isActive, role } = req.body;

  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (isActive !== undefined) {
    updates.push(`is_active = $${paramCount++}`);
    values.push(isActive);
  }
  if (role) {
    updates.push(`role = $${paramCount++}`);
    values.push(role);
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`, values);

  if (result.rows.length === 0) {
    throw new AppError('User not found', 404);
  }

  res.json({ success: true, message: 'User updated', data: { user: result.rows[0] } });
});

export const getSellers = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, status } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const conditions: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  if (status) {
    conditions.push(`s.status = $${paramCount++}`);
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM sellers s ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT s.*, u.name as user_name, u.email as user_email
     FROM sellers s
     JOIN users u ON u.id = s.user_id
     ${whereClause}
     ORDER BY s.created_at DESC
     LIMIT $${paramCount++} OFFSET $${paramCount++}`,
    [...params, Number(limit), offset]
  );

  res.json({
    success: true,
    data: { sellers: result.rows },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const updateSellerStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  const result = await pool.query(
    'UPDATE sellers SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
    [status, id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Seller not found', 404);
  }

  res.json({ success: true, message: 'Seller status updated', data: { seller: result.rows[0] } });
});

export const getProductsAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, status, sellerId, categoryId } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const conditions: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  if (status) {
    conditions.push(`p.status = $${paramCount++}`);
    params.push(status);
  }
  if (sellerId) {
    conditions.push(`p.seller_id = $${paramCount++}`);
    params.push(sellerId);
  }
  if (categoryId) {
    conditions.push(`p.category_id = $${paramCount++}`);
    params.push(categoryId);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM products p ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT p.*, s.business_name, c.name as category_name
     FROM products p
     LEFT JOIN sellers s ON s.id = p.seller_id
     LEFT JOIN categories c ON c.id = p.category_id
     ${whereClause}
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

export const updateProductStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, isFeatured, isDealOfDay } = req.body;

  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (status) {
    updates.push(`status = $${paramCount++}`);
    values.push(status);
  }
  if (isFeatured !== undefined) {
    updates.push(`is_featured = $${paramCount++}`);
    values.push(isFeatured);
  }
  if (isDealOfDay !== undefined) {
    updates.push(`is_deal_of_day = $${paramCount++}`);
    values.push(isDealOfDay);
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(`UPDATE products SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`, values);

  if (result.rows.length === 0) {
    throw new AppError('Product not found', 404);
  }

  res.json({ success: true, message: 'Product updated', data: { product: result.rows[0] } });
});

export const getOrdersAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, status, startDate, endDate } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const conditions: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  if (status) {
    conditions.push(`o.status = $${paramCount++}`);
    params.push(status);
  }
  if (startDate) {
    conditions.push(`o.created_at >= $${paramCount++}`);
    params.push(startDate);
  }
  if (endDate) {
    conditions.push(`o.created_at <= $${paramCount++}`);
    params.push(endDate);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM orders o ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT o.*, u.name as user_name, u.email as user_email, s.business_name as seller_name
     FROM orders o
     JOIN users u ON u.id = o.user_id
     LEFT JOIN sellers s ON s.id = o.seller_id
     ${whereClause}
     ORDER BY o.created_at DESC
     LIMIT $${paramCount++} OFFSET $${paramCount++}`,
    [...params, Number(limit), offset]
  );

  res.json({
    success: true,
    data: { orders: result.rows.map(r => ({
      ...r,
      subtotal: parseFloat(r.subtotal),
      total: parseFloat(r.total),
    })) },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, location } = req.body;

  const validStatuses = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded'];
  if (!validStatuses.includes(status)) {
    throw new AppError('Invalid status', 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const orderResult = await client.query('SELECT * FROM orders WHERE id = $1', [id]);
    if (orderResult.rows.length === 0) {
      throw new AppError('Order not found', 404);
    }

    const order = orderResult.rows[0];

    await client.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
      [status, id]
    );

    if (status === 'delivered') {
      await client.query('UPDATE orders SET delivered_at = NOW() WHERE id = $1', [id]);
    }

    await client.query(
      `INSERT INTO order_tracking (id, order_id, status, description, location, timestamp)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [randomUUID(), id, status, `Order ${String(status).split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}`, location || '']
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

export const getCoupons = asyncHandler(async (req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM coupons ORDER BY created_at DESC');
  res.json({ success: true, data: { coupons: result.rows } });
});

export const createCoupon = asyncHandler(async (req: Request, res: Response) => {
  const { code, name, description, type, value, minOrderAmount, maxDiscount, usageLimit, userLimit, startDate, endDate, applicableCategories, applicableProducts } = req.body;

  const id = randomUUID();
  await pool.query(
    `INSERT INTO coupons (id, code, name, description, type, value, min_order_amount, max_discount, usage_limit, user_limit, start_date, end_date, applicable_categories, applicable_products)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [id, code, name, description, type, value, minOrderAmount, maxDiscount, usageLimit, userLimit, startDate, endDate, applicableCategories, applicableProducts]
  );

  const result = await pool.query('SELECT * FROM coupons WHERE id = $1', [id]);
  res.status(201).json({ success: true, message: 'Coupon created', data: { coupon: result.rows[0] } });
});

export const updateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  const fields = ['name', 'description', 'type', 'value', 'min_order_amount', 'max_discount', 'usage_limit', 'user_limit', 'start_date', 'end_date', 'is_active', 'applicable_categories', 'applicable_products'];
  
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = $${paramCount++}`);
      values.push(req.body[field]);
    }
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(`UPDATE coupons SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`, values);

  if (result.rows.length === 0) {
    throw new AppError('Coupon not found', 404);
  }

  res.json({ success: true, message: 'Coupon updated', data: { coupon: result.rows[0] } });
});

export const deleteCoupon = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await pool.query('DELETE FROM coupons WHERE id = $1', [id]);
  res.json({ success: true, message: 'Coupon deleted' });
});

export const getBannersAdmin = asyncHandler(async (req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM banners ORDER BY position, sort_order');
  res.json({ success: true, data: { banners: result.rows } });
});

export const createBanner = asyncHandler(async (req: Request, res: Response) => {
  const { title, subtitle, image, mobileImage, link, linkType, position, sortOrder, isActive, startDate, endDate } = req.body;

  const id = randomUUID();
  await pool.query(
    `INSERT INTO banners (id, title, subtitle, image, mobile_image, link, link_type, position, sort_order, is_active, start_date, end_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [id, title, subtitle, image, mobileImage, link, linkType, position, sortOrder, isActive, startDate, endDate]
  );

  const result = await pool.query('SELECT * FROM banners WHERE id = $1', [id]);
  res.status(201).json({ success: true, message: 'Banner created', data: { banner: result.rows[0] } });
});

export const updateBanner = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  const fields = ['title', 'subtitle', 'image', 'mobile_image', 'link', 'link_type', 'position', 'sort_order', 'is_active', 'start_date', 'end_date'];
  
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = $${paramCount++}`);
      values.push(req.body[field]);
    }
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(`UPDATE banners SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`, values);

  if (result.rows.length === 0) {
    throw new AppError('Banner not found', 404);
  }

  res.json({ success: true, message: 'Banner updated', data: { banner: result.rows[0] } });
});

export const deleteBanner = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await pool.query('DELETE FROM banners WHERE id = $1', [id]);
  res.json({ success: true, message: 'Banner deleted' });
});

export const getReviewsAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, status } = req.query;
  const offset = (Number(page) - 1) * Number(limit);

  const conditions: string[] = [];
  const params: any[] = [];
  let paramCount = 1;

  if (status) {
    conditions.push(`pr.status = $${paramCount++}`);
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM product_reviews pr ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT pr.*, p.name as product_name, u.name as user_name
     FROM product_reviews pr
     JOIN products p ON p.id = pr.product_id
     JOIN users u ON u.id = pr.user_id
     ${whereClause}
     ORDER BY pr.created_at DESC
     LIMIT $${paramCount++} OFFSET $${paramCount++}`,
    [...params, Number(limit), offset]
  );

  res.json({
    success: true,
    data: { reviews: result.rows },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const updateReviewStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  const result = await pool.query('UPDATE product_reviews SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *', [status, id]);

  if (result.rows.length === 0) {
    throw new AppError('Review not found', 404);
  }

  res.json({ success: true, message: 'Review status updated', data: { review: result.rows[0] } });
});

export const getCategoriesAdmin = asyncHandler(async (req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM categories ORDER BY level, sort_order, name');
  res.json({ success: true, data: { categories: result.rows } });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const { name, slug, description, image, parentId, sortOrder } = req.body;

  const id = randomUUID();
  const parentResult = parentId ? await pool.query('SELECT level FROM categories WHERE id = $1', [parentId]) : { rows: [{ level: -1 }] };
  const level = (parentResult.rows[0]?.level || -1) + 1;

  await pool.query(
    `INSERT INTO categories (id, name, slug, description, image, parent_id, level, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, name, slug, description, image, parentId, level, sortOrder || 0]
  );

  const result = await pool.query('SELECT * FROM categories WHERE id = $1', [id]);
  res.status(201).json({ success: true, message: 'Category created', data: { category: result.rows[0] } });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  const fields = ['name', 'slug', 'description', 'image', 'parent_id', 'sort_order', 'is_active'];
  
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = $${paramCount++}`);
      values.push(req.body[field]);
    }
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(`UPDATE categories SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`, values);

  if (result.rows.length === 0) {
    throw new AppError('Category not found', 404);
  }

  res.json({ success: true, message: 'Category updated', data: { category: result.rows[0] } });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await pool.query('DELETE FROM categories WHERE id = $1', [id]);
  res.json({ success: true, message: 'Category deleted' });
});

export const getBrandsAdmin = asyncHandler(async (req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM brands ORDER BY name');
  res.json({ success: true, data: { brands: result.rows } });
});

export const createBrand = asyncHandler(async (req: Request, res: Response) => {
  const { name, slug, logo, description } = req.body;

  const id = randomUUID();
  await pool.query('INSERT INTO brands (id, name, slug, logo, description) VALUES ($1, $2, $3, $4, $5)', [id, name, slug, logo, description]);

  const result = await pool.query('SELECT * FROM brands WHERE id = $1', [id]);
  res.status(201).json({ success: true, message: 'Brand created', data: { brand: result.rows[0] } });
});

export const updateBrand = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  const fields = ['name', 'slug', 'logo', 'description', 'is_active'];
  
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      updates.push(`${field} = $${paramCount++}`);
      values.push(req.body[field]);
    }
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(`UPDATE brands SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`, values);

  if (result.rows.length === 0) {
    throw new AppError('Brand not found', 404);
  }

  res.json({ success: true, message: 'Brand updated', data: { brand: result.rows[0] } });
});

export const deleteBrand = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  await pool.query('DELETE FROM brands WHERE id = $1', [id]);
  res.json({ success: true, message: 'Brand deleted' });
});