import { Request, Response } from 'express';
import { randomUUID as uuidv4 } from 'node:crypto';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getAddresses = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const result = await pool.query(
    'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
    [userId]
  );

  res.json({ success: true, data: { addresses: result.rows } });
});

export const getAddressById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const result = await pool.query('SELECT * FROM addresses WHERE id = $1 AND user_id = $2', [id, userId]);
  
  if (result.rows.length === 0) {
    throw new AppError('Address not found', 404);
  }

  res.json({ success: true, data: { address: result.rows[0] } });
});

export const createAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { type, name, phone, addressLine1, addressLine2, city, state, pincode, country, landmark, isDefault } = req.body;

  if (isDefault) {
    await pool.query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1 AND type = $2', [userId, type]);
  }

  const addressId = uuidv4();
  await pool.query(
    `INSERT INTO addresses (id, user_id, type, name, phone, address_line1, address_line2, city, state, pincode, country, landmark, is_default)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [addressId, userId, type, name, phone, addressLine1, addressLine2, city, state, pincode, country || 'India', landmark, isDefault || false]
  );

  const result = await pool.query('SELECT * FROM addresses WHERE id = $1', [addressId]);

  res.status(201).json({ success: true, message: 'Address added', data: { address: result.rows[0] } });
});

export const updateAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;
  const { type, name, phone, addressLine1, addressLine2, city, state, pincode, country, landmark, isDefault } = req.body;

  const existingResult = await pool.query('SELECT * FROM addresses WHERE id = $1 AND user_id = $2', [id, userId]);
  
  if (existingResult.rows.length === 0) {
    throw new AppError('Address not found', 404);
  }

  if (isDefault) {
    await pool.query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1 AND type = $2', [userId, type || existingResult.rows[0].type]);
  }

  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  const fields = {
    type, name, phone, address_line1: addressLine1, address_line2: addressLine2,
    city, state, pincode, country, landmark, is_default: isDefault,
  };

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
  values.push(id, userId);

  await pool.query(`UPDATE addresses SET ${updates.join(', ')} WHERE id = $${paramCount++} AND user_id = $${paramCount}`, values);

  const result = await pool.query('SELECT * FROM addresses WHERE id = $1', [id]);

  res.json({ success: true, message: 'Address updated', data: { address: result.rows[0] } });
});

export const deleteAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const result = await pool.query('DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]);
  
  if (result.rows.length === 0) {
    throw new AppError('Address not found', 404);
  }

  res.json({ success: true, message: 'Address deleted' });
});

export const setDefaultAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const addressResult = await pool.query('SELECT * FROM addresses WHERE id = $1 AND user_id = $2', [id, userId]);
  
  if (addressResult.rows.length === 0) {
    throw new AppError('Address not found', 404);
  }

  const address = addressResult.rows[0];

  await pool.query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1 AND type = $2', [userId, address.type]);
  await pool.query('UPDATE addresses SET is_default = TRUE, updated_at = NOW() WHERE id = $1', [id]);

  res.json({ success: true, message: 'Default address updated' });
});