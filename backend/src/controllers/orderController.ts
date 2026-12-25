import { Request, Response } from 'express';
import { randomUUID as uuidv4 } from 'node:crypto';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

function generateOrderNumber(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
  return `AD${year}${month}${day}${random}`;
}

export const createOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { addressId, paymentMethod, couponCode, notes } = req.body;

  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const cartResult = await client.query(
      `SELECT 
        ci.id, ci.quantity, ci.variant_id,
        pv.price, pv.compare_at_price, pv.stock, pv.product_id,
        p.name as product_name, p.sku
      FROM cart_items ci
      JOIN product_variants pv ON pv.id = ci.variant_id
      JOIN products p ON p.id = pv.product_id
      WHERE ci.user_id = $1 AND p.status = 'active' AND pv.is_active = TRUE`,
      [userId]
    );

    if (cartResult.rows.length === 0) {
      throw new AppError('Cart is empty', 400);
    }

    for (const item of cartResult.rows) {
      if (item.stock < item.quantity) {
        throw new AppError(`Insufficient stock for ${item.product_name}`, 400);
      }
    }

    const addressResult = await client.query('SELECT * FROM addresses WHERE id = $1 AND user_id = $2', [addressId, userId]);
    
    if (addressResult.rows.length === 0) {
      throw new AppError('Address not found', 404);
    }

    const address = addressResult.rows[0];

    let subtotal = 0;
    let discount = 0;
    const orderItems: any[] = [];

    for (const item of cartResult.rows) {
      const itemTotal = parseFloat(item.price) * item.quantity;
      const itemDiscount = item.compare_at_price 
        ? (parseFloat(item.compare_at_price) - parseFloat(item.price)) * item.quantity 
        : 0;
      
      subtotal += itemTotal;
      discount += itemDiscount;

      orderItems.push({
        variantId: item.variant_id,
        productName: item.product_name,
        variantName: 'Default',
        sku: item.sku,
        price: parseFloat(item.price),
        quantity: item.quantity,
        discount: itemDiscount,
        tax: Math.round(itemTotal * 0.18),
        total: itemTotal - itemDiscount + Math.round(itemTotal * 0.18),
      });
    }

    let couponDiscount = 0;
    if (couponCode) {
      const couponResult = await client.query(
        `SELECT * FROM coupons 
         WHERE code = $1 AND is_active = TRUE 
         AND start_date <= NOW() AND end_date >= NOW()
         AND (usage_limit IS NULL OR usage_count < usage_limit)`,
        [couponCode]
      );

      if (couponResult.rows.length > 0) {
        const coupon = couponResult.rows[0];
        
        if (coupon.min_order_amount && subtotal < coupon.min_order_amount) {
          throw new AppError(`Minimum order amount for this coupon is ₹${coupon.min_order_amount}`, 400);
        }

        if (coupon.type === 'percentage') {
          couponDiscount = Math.round(subtotal * coupon.value / 100);
          if (coupon.max_discount && couponDiscount > coupon.max_discount) {
            couponDiscount = coupon.max_discount;
          }
        } else {
          couponDiscount = coupon.value;
        }
      }
    }

    const shippingCharges = subtotal >= 500 ? 0 : 40;
    const tax = Math.round((subtotal - discount - couponDiscount) * 0.18);
    const total = subtotal - discount - couponDiscount + shippingCharges + tax;

    const orderId = uuidv4();
    const orderNumber = generateOrderNumber();

    await client.query(
      `INSERT INTO orders (
        id, order_number, user_id, status, payment_status, subtotal, discount, 
        shipping_charges, tax, total, currency, coupon_code, coupon_discount, notes,
        estimated_delivery_date
      ) VALUES ($1, $2, $3, 'placed', $4, $5, $6, $7, $8, $9, 'INR', $10, $11, $12, NOW() + INTERVAL '3 days')`,
      [orderId, orderNumber, userId, paymentMethod === 'cod' ? 'pending' : 'pending', subtotal, discount, shippingCharges, tax, total, couponCode, couponDiscount, notes]
    );

    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (id, order_id, variant_id, product_name, variant_name, sku, price, quantity, discount, tax, total)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [uuidv4(), orderId, item.variantId, item.productName, item.variantName, item.sku, item.price, item.quantity, item.discount, item.tax, item.total]
      );

      await client.query(
        'UPDATE product_variants SET stock = stock - $1 WHERE id = $2',
        [item.quantity, item.variantId]
      );
    }

    await client.query(
      `INSERT INTO order_tracking (id, order_id, status, description, timestamp)
       VALUES ($1, $2, 'placed', 'Order placed successfully', NOW())`,
      [uuidv4(), orderId]
    );

    if (couponCode) {
      await client.query('UPDATE coupons SET usage_count = usage_count + 1 WHERE code = $1', [couponCode]);
    }

    await client.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);

    await client.query('COMMIT');

    const paymentId = uuidv4();
    await pool.query(
      `INSERT INTO payments (id, order_id, user_id, amount, method, status)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [paymentId, orderId, userId, total, paymentMethod, paymentMethod === 'cod' ? 'pending' : 'pending']
    );

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: {
        order: {
          id: orderId,
          orderNumber,
          total,
          paymentMethod,
          estimatedDeliveryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        },
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

export const getOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 10, status } = req.query;

  const offset = (Number(page) - 1) * Number(limit);
  const conditions = ['user_id = $1'];
  const params: any[] = [userId];
  let paramCount = 2;

  if (status) {
    conditions.push(`status = $${paramCount++}`);
    params.push(status);
  }

  const whereClause = conditions.join(' AND ');

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM orders WHERE ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT o.*, 
      json_agg(json_build_object(
        'id', oi.id, 'product_name', oi.product_name, 'variant_name', oi.variant_name,
        'sku', oi.sku, 'price', oi.price, 'quantity', oi.quantity, 'total', oi.total
      )) as items
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    WHERE ${whereClause}
    GROUP BY o.id
    ORDER BY o.created_at DESC
    LIMIT $${paramCount++} OFFSET $${paramCount++}`,
    [...params, Number(limit), offset]
  );

  const orders = result.rows.map(row => ({
    ...row,
    items: row.items[0]?.id ? row.items : [],
    subtotal: parseFloat(row.subtotal),
    discount: parseFloat(row.discount),
    shippingCharges: parseFloat(row.shipping_charges),
    tax: parseFloat(row.tax),
    total: parseFloat(row.total),
    couponDiscount: parseFloat(row.coupon_discount),
  }));

  res.json({
    success: true,
    data: { orders },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const getOrderById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const orderResult = await pool.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [id, userId]);
  
  if (orderResult.rows.length === 0) {
    throw new AppError('Order not found', 404);
  }

  const order = orderResult.rows[0];

  const itemsResult = await pool.query(
    `SELECT oi.*, pv.images, pv.attributes
     FROM order_items oi
     LEFT JOIN product_variants pv ON pv.id = oi.variant_id
     WHERE oi.order_id = $1`,
    [id]
  );

  const trackingResult = await pool.query(
    'SELECT * FROM order_tracking WHERE order_id = $1 ORDER BY timestamp ASC',
    [id]
  );

  const paymentResult = await pool.query('SELECT * FROM payments WHERE order_id = $1', [id]);

  res.json({
    success: true,
    data: {
      order: {
        ...order,
        subtotal: parseFloat(order.subtotal),
        discount: parseFloat(order.discount),
        shippingCharges: parseFloat(order.shipping_charges),
        tax: parseFloat(order.tax),
        total: parseFloat(order.total),
        couponDiscount: parseFloat(order.coupon_discount),
        items: itemsResult.rows.map(item => ({
          ...item,
          price: parseFloat(item.price),
          discount: parseFloat(item.discount),
          tax: parseFloat(item.tax),
          total: parseFloat(item.total),
        })),
        tracking: trackingResult.rows,
        payment: paymentResult.rows[0] ? {
          ...paymentResult.rows[0],
          amount: parseFloat(paymentResult.rows[0].amount),
        } : null,
      },
    },
  });
});

export const cancelOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const { reason } = req.body;

  const orderResult = await pool.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [id, userId]);
  
  if (orderResult.rows.length === 0) {
    throw new AppError('Order not found', 404);
  }

  const order = orderResult.rows[0];

  if (!['placed', 'confirmed'].includes(order.status)) {
    throw new AppError('Order cannot be cancelled at this stage', 400);
  }

  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    await client.query(
      `UPDATE orders SET status = 'cancelled', cancel_reason = $1, cancelled_at = NOW(), updated_at = NOW() WHERE id = $2`,
      [reason, id]
    );

    const itemsResult = await client.query('SELECT variant_id, quantity FROM order_items WHERE order_id = $1', [id]);
    
    for (const item of itemsResult.rows) {
      await client.query('UPDATE product_variants SET stock = stock + $1 WHERE id = $2', [item.quantity, item.variant_id]);
    }

    await client.query(
      `INSERT INTO order_tracking (id, order_id, status, description, timestamp)
       VALUES ($1, $2, 'cancelled', $3, NOW())`,
      [uuidv4(), id, `Order cancelled: ${reason}`]
    );

    await client.query('COMMIT');

    res.json({ success: true, message: 'Order cancelled successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

export const getOrderTracking = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const orderResult = await pool.query('SELECT id, order_number, status, estimated_delivery_date FROM orders WHERE id = $1 AND user_id = $2', [id, userId]);
  
  if (orderResult.rows.length === 0) {
    throw new AppError('Order not found', 404);
  }

  const trackingResult = await pool.query(
    'SELECT status, description, location, timestamp FROM order_tracking WHERE order_id = $1 ORDER BY timestamp ASC',
    [id]
  );

  const statusOrder = ['placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
  const currentStatusIndex = statusOrder.indexOf(orderResult.rows[0].status);

  const timeline = statusOrder.map((status, index) => {
    const tracking = trackingResult.rows.find(t => t.status === status);
    return {
      status,
      label: status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      completed: index <= currentStatusIndex,
      current: index === currentStatusIndex,
      timestamp: tracking?.timestamp || null,
      description: tracking?.description || '',
      location: tracking?.location || '',
    };
  });

  res.json({
    success: true,
    data: {
      orderNumber: orderResult.rows[0].order_number,
      currentStatus: orderResult.rows[0].status,
      estimatedDeliveryDate: orderResult.rows[0].estimated_delivery_date,
      timeline,
    },
  });
});

export const createReturn = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { orderId } = req.params;
  const { orderItemId, reason, images } = req.body;

  const orderResult = await pool.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [orderId, userId]);
  
  if (orderResult.rows.length === 0) {
    throw new AppError('Order not found', 404);
  }

  const order = orderResult.rows[0];

  if (order.status !== 'delivered') {
    throw new AppError('Only delivered orders can be returned', 400);
  }

  const deliveredDate = new Date(order.delivered_at);
  const daysSinceDelivered = (Date.now() - deliveredDate.getTime()) / (1000 * 60 * 60 * 24);
  
  if (daysSinceDelivered > 30) {
    throw new AppError('Return window expired (30 days)', 400);
  }

  const itemResult = await pool.query('SELECT * FROM order_items WHERE id = $1 AND order_id = $2', [orderItemId, orderId]);
  
  if (itemResult.rows.length === 0) {
    throw new AppError('Order item not found', 404);
  }

  const returnId = uuidv4();
  
  await pool.query(
    `INSERT INTO order_tracking (id, order_id, status, description, timestamp)
     VALUES ($1, $2, 'returned', $3, NOW())`,
    [returnId, orderId, `Return requested: ${reason}`]
  );

  res.json({ success: true, message: 'Return request submitted', data: { returnId } });
});