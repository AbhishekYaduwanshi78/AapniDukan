import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { pool } from '../db/pool';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, AuthRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { config } from '../config';

const OTP_STORE = new Map<string, { otp: string; expiresAt: number; attempts: number }>();

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function sendOTP(contact: string, otp: string): Promise<void> {
  console.log(`OTP for ${contact}: ${otp}`);
  return Promise.resolve();
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, phone, password } = req.body;

  const existingUser = await pool.query(
    'SELECT id FROM users WHERE email = $1 OR phone = $2',
    [email, phone]
  );

  if (existingUser.rows.length > 0) {
    throw new AppError('Email or phone already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const userId = uuidv4();

  await pool.query(
    `INSERT INTO users (id, name, email, phone, password_hash, is_verified) 
     VALUES ($1, $2, $3, $4, $5, FALSE)`,
    [userId, name, email, phone, passwordHash]
  );

  const otp = generateOTP();
  OTP_STORE.set(email, { otp, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });
  OTP_STORE.set(phone, { otp, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });
  await sendOTP(email, otp);
  await sendOTP(phone, otp);

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please verify your email and phone.',
    data: { userId, email, phone },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, phone, password } = req.body;

  const query = email 
    ? 'SELECT * FROM users WHERE email = $1' 
    : 'SELECT * FROM users WHERE phone = $1';
  const param = email || phone;

  const result = await pool.query(query, [param]);

  if (result.rows.length === 0) {
    throw new AppError('Invalid credentials', 401);
  }

  const user = result.rows[0];

  if (!user.is_active) {
    throw new AppError('Account is deactivated', 403);
  }

  const isValidPassword = await bcrypt.compare(password, user.password_hash);
  if (!isValidPassword) {
    throw new AppError('Invalid credentials', 401);
  }

  await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

  const payload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isVerified: user.is_verified,
        avatar: user.avatar,
      },
      accessToken,
    },
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  res.clearCookie('refreshToken');
  res.json({ success: true, message: 'Logged out successfully' });
});

export const refreshAccessToken = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

  if (!refreshToken) {
    throw new AppError('Refresh token required', 401);
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload) {
    throw new AppError('Invalid refresh token', 401);
  }

  const result = await pool.query('SELECT id, email, role FROM users WHERE id = $1 AND is_active = TRUE', [payload.userId]);
  
  if (result.rows.length === 0) {
    throw new AppError('User not found or deactivated', 401);
  }

  const user = result.rows[0];
  const newPayload = { userId: user.id, email: user.email, role: user.role };
  const accessToken = generateAccessToken(newPayload);
  const newRefreshToken = generateRefreshToken(newPayload);

  res.cookie('refreshToken', newRefreshToken, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ success: true, data: { accessToken } });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email, phone } = req.body;
  const contact = email || phone;

  const query = email ? 'SELECT id, email FROM users WHERE email = $1' : 'SELECT id, phone FROM users WHERE phone = $1';
  const result = await pool.query(query, [contact]);

  if (result.rows.length === 0) {
    return res.json({ success: true, message: 'If the account exists, a reset link has been sent' });
  }

  const user = result.rows[0];
  const otp = generateOTP();
  const key = email ? user.email : user.phone;
  
  OTP_STORE.set(key, { otp, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });
  await sendOTP(key, otp);

  res.json({ success: true, message: 'OTP sent for password reset' });
});

export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email, phone, otp } = req.body;
  const contact = email || phone;

  const stored = OTP_STORE.get(contact);
  if (!stored) {
    throw new AppError('OTP expired or not requested', 400);
  }

  if (Date.now() > stored.expiresAt) {
    OTP_STORE.delete(contact);
    throw new AppError('OTP expired', 400);
  }

  if (stored.attempts >= 5) {
    OTP_STORE.delete(contact);
    throw new AppError('Too many attempts. Request a new OTP', 400);
  }

  if (stored.otp !== otp) {
    stored.attempts++;
    OTP_STORE.set(contact, stored);
    throw new AppError('Invalid OTP', 400);
  }

  OTP_STORE.delete(contact);
  res.json({ success: true, message: 'OTP verified successfully' });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email, phone, password } = req.body;
  const contact = email || phone;

  const passwordHash = await bcrypt.hash(password, 10);
  
  const query = email 
    ? 'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE email = $2' 
    : 'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE phone = $2';
  
  await pool.query(query, [passwordHash, contact]);

  res.json({ success: true, message: 'Password reset successful' });
});

export const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user!.id;

  const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  const user = result.rows[0];

  const isValid = await bcrypt.compare(currentPassword, user.password_hash);
  if (!isValid) {
    throw new AppError('Current password is incorrect', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, userId]);

  res.json({ success: true, message: 'Password changed successfully' });
});

export const getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const result = await pool.query(
    'SELECT id, name, email, phone, role, is_verified, avatar, created_at FROM users WHERE id = $1',
    [userId]
  );

  res.json({ success: true, data: { user: result.rows[0] } });
});

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { name, avatar } = req.body;
  const userId = req.user!.id;

  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (name) {
    updates.push(`name = $${paramCount++}`);
    values.push(name);
  }
  if (avatar) {
    updates.push(`avatar = $${paramCount++}`);
    values.push(avatar);
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push(`updated_at = NOW()`);
  values.push(userId);

  await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${paramCount}`, values);

  const result = await pool.query(
    'SELECT id, name, email, phone, role, is_verified, avatar, created_at FROM users WHERE id = $1',
    [userId]
  );

  res.json({ success: true, data: { user: result.rows[0] } });
});

export const sendOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email, phone } = req.body;
  const contact = email || phone;

  const otp = generateOTP();
  OTP_STORE.set(contact, { otp, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });
  await sendOTP(contact, otp);

  res.json({ success: true, message: 'OTP sent successfully' });
});

export const verifyEmailPhone = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { email, phone, otp } = req.body;
  const userId = req.user!.id;

  const contact = email || phone;
  const stored = OTP_STORE.get(contact);

  if (!stored || Date.now() > stored.expiresAt || stored.otp !== otp) {
    throw new AppError('Invalid or expired OTP', 400);
  }

  const updates = [];
  if (email) updates.push('email = $1');
  if (phone) updates.push('phone = $2');
  updates.push('is_verified = TRUE');
  updates.push('updated_at = NOW()');

  const values = [email, phone, userId].filter(Boolean);
  await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${values.length}`, values);

  OTP_STORE.delete(contact);

  res.json({ success: true, message: 'Email/Phone verified successfully' });
});