import { Request, Response } from 'express';
import { randomUUID as uuidv4 } from 'node:crypto';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const processPayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { orderId, method } = req.body;

  const orderResult = await pool.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2', [orderId, userId]);
  
  if (orderResult.rows.length === 0) {
    throw new AppError('Order not found', 404);
  }

  const order = orderResult.rows[0];

  if (order.payment_status === 'paid') {
    throw new AppError('Order already paid', 400);
  }

  if (method === 'cod' && order.total > 50000) {
    throw new AppError('Cash on Delivery not available for orders above ₹50,000', 400);
  }

  let transactionId: string;
  let gatewayResponse: any = {};
  let status: 'paid' | 'failed' | 'pending' = 'paid';

  switch (method) {
    case 'upi':
      transactionId = `UPI${Date.now()}${Math.floor(Math.random() * 1000)}`;
      gatewayResponse = { simulated: true, status: 'DEMO', transactionId };
      break;
    case 'card':
      transactionId = `CARD${Date.now()}${Math.floor(Math.random() * 1000)}`;
      gatewayResponse = { simulated: true, status: 'DEMO', transactionId };
      break;
    case 'netbanking':
      transactionId = `NB${Date.now()}${Math.floor(Math.random() * 1000)}`;
      gatewayResponse = { simulated: true, status: 'DEMO', transactionId };
      break;
    case 'wallet':
      transactionId = `WALLET${Date.now()}${Math.floor(Math.random() * 1000)}`;
      gatewayResponse = { wallet: 'aapnidukan_wallet', status: 'SUCCESS', transactionId };
      break;
    case 'cod':
      transactionId = `COD${Date.now()}${Math.floor(Math.random() * 1000)}`;
      gatewayResponse = { method: 'COD', status: 'PENDING', transactionId };
      status = 'pending';
      break;
    default:
      throw new AppError('Invalid payment method', 400);
  }

  const paymentId = uuidv4();
  await pool.query(
    `INSERT INTO payments (id, order_id, user_id, amount, method, status, transaction_id, gateway_response, paid_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [paymentId, orderId, userId, order.total, method, status, transactionId, gatewayResponse, status === 'paid' ? new Date() : null]
  );

  if (status === 'paid') {
    await pool.query(
      `UPDATE orders SET payment_status = 'paid', status = 'confirmed', updated_at = NOW() WHERE id = $1`,
      [orderId]
    );

    await pool.query(
      `INSERT INTO order_tracking (id, order_id, status, description, timestamp)
       VALUES ($1, $2, 'confirmed', 'Payment confirmed, order confirmed', NOW())`,
      [uuidv4(), orderId]
    );
  } else {
    await pool.query(
      `UPDATE orders SET payment_status = 'pending', updated_at = NOW() WHERE id = $1`,
      [orderId]
    );
  }

  res.json({
    success: true,
    message: status === 'paid' ? 'DEMO payment recorded; no money moved' : 'DEMO cash-on-delivery order recorded',
    data: {
      payment: {
        id: paymentId,
        transactionId,
        status,
        amount: order.total,
        method,
      },
      order: {
        id: orderId,
        orderNumber: order.order_number,
        status: status === 'paid' ? 'confirmed' : 'placed',
      },
    },
  });
});

export const getPaymentStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { orderId } = req.params;

  const result = await pool.query(
    `SELECT p.*, o.order_number, o.status as order_status
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     WHERE p.order_id = $1 AND p.user_id = $2`,
    [orderId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Payment not found', 404);
  }

  const payment = result.rows[0];
  res.json({
    success: true,
    data: {
      payment: {
        ...payment,
        amount: parseFloat(payment.amount),
        refundAmount: payment.refund_amount ? parseFloat(payment.refund_amount) : null,
      },
    },
  });
});

// External payment callback deliberately unavailable in demo.

export const initiateRefund = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { paymentId } = req.params;
  const { amount, reason } = req.body;

  const paymentResult = await pool.query(
    `SELECT p.*, o.user_id, o.status as order_status
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     WHERE p.id = $1`,
    [paymentId]
  );

  if (paymentResult.rows.length === 0) {
    throw new AppError('Payment not found', 404);
  }

  const payment = paymentResult.rows[0];

  if (payment.user_id !== userId && req.user!.role !== 'admin') {
    throw new AppError('Unauthorized', 403);
  }

  if (payment.status !== 'paid') {
    throw new AppError('Only paid payments can be refunded', 400);
  }

  if (payment.order_status === 'refunded') {
    throw new AppError('Order already refunded', 400);
  }

  const refundAmount = amount === undefined ? Number(payment.amount) : Number(amount);
  if (!Number.isFinite(refundAmount) || refundAmount <= 0) throw new AppError('Invalid refund amount', 400);
  
  if (refundAmount > payment.amount) {
    throw new AppError('Refund amount cannot exceed payment amount', 400);
  }

  const refundTransactionId = `REFUND${Date.now()}${Math.floor(Math.random() * 1000)}`;

  await pool.query(
    `UPDATE payments SET 
       status = $1, 
       refunded_at = NOW(), 
       refund_amount = $2,
       gateway_response = jsonb_set(COALESCE(gateway_response, '{}'), '{refund}', $3)
     WHERE id = $4`,
    [refundAmount === payment.amount ? 'refunded' : 'partial_refund', refundAmount, JSON.stringify({ transactionId: refundTransactionId, reason }), paymentId]
  );

  await pool.query(
    `UPDATE orders SET 
       payment_status = $1, 
       status = $2,
       updated_at = NOW()
     WHERE id = $3`,
    [refundAmount === payment.amount ? 'refunded' : 'partial_refund', refundAmount === payment.amount ? 'refunded' : payment.order_status, payment.order_id]
  );

  await pool.query(
    `INSERT INTO order_tracking (id, order_id, status, description, timestamp)
     VALUES ($1, $2, 'refunded', $3, NOW())`,
    [uuidv4(), payment.order_id, `Refund of ₹${refundAmount} initiated: ${reason}`]
  );

  res.json({
    success: true,
    message: 'Refund initiated successfully',
    data: { refundTransactionId, amount: refundAmount },
  });
});