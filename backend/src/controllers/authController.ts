import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { randomUUID as uuidv4 } from 'node:crypto';
import { pool } from '../db/pool';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, verifyAccessToken, AuthRequest } from '../middleware/auth';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { config } from '../config';
import { DemoVerification, demoSessions } from '../security/demo';

const verification = new DemoVerification();
const cookieSettings = { httpOnly: true, sameSite: 'lax' as const, secure: config.nodeEnv === 'production', path: '/' };
function setSessionCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie('accessToken', accessToken, {...cookieSettings, maxAge: 15 * 60 * 1000});
  res.cookie('refreshToken', refreshToken, {...cookieSettings, maxAge: 7 * 24 * 60 * 60 * 1000});
}
function clearSessionCookies(res: Response) {
  res.clearCookie('accessToken', cookieSettings);
  res.clearCookie('refreshToken', cookieSettings);
}
function requireDemoOtp(): void {
  if (process.env.DEMO_LOG_OTP !== 'true') throw new AppError('Local demonstration OTP delivery is disabled', 503);
}
function issueCode(purpose: 'registration' | 'reset', contact: string): void {
  requireDemoOtp();
  let code: string;
  try { code = verification.issue(purpose, contact); }
  catch { throw new AppError('Please wait before requesting another code', 429); }
  // Explicitly opt-in, local demonstration only. Never log real contact details.
  console.info('[local demo OTP]', purpose, code);
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  requireDemoOtp();
  const { name, email, phone, password } = req.body;

  const existingUser = await pool.query(
    'SELECT id FROM users WHERE email = $1 OR phone = $2',
    [email, phone]
  );

  if (existingUser.rows.length > 0) {
    throw new AppError('Email or phone already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const userId = uuidv4();

  await pool.query(
    `INSERT INTO users (id, name, email, phone, password_hash, is_verified) 
     VALUES ($1, $2, $3, $4, $5, FALSE)`,
    [userId, name, email, phone, passwordHash]
  );

  issueCode('registration', email);

  res.status(201).json({
    success: true,
    message: 'Registration created for local demo. Verify the code from the server terminal.',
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

  if (!user.is_verified) throw new AppError('Account verification required', 403);

  await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

  const session = demoSessions.create(user.id);
  const payload = { userId: user.id, email: user.email, role: user.role, sessionId: session.sessionId };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken({...payload, refreshId: session.refreshId});

  setSessionCookies(res, accessToken, refreshToken);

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
    },
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const payload = (req.cookies?.accessToken && verifyAccessToken(req.cookies.accessToken)) || (req.cookies?.refreshToken && verifyRefreshToken(req.cookies.refreshToken));
  if(payload?.sessionId) demoSessions.revoke(payload.sessionId);
  clearSessionCookies(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const refreshAccessToken = asyncHandler(async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.refreshToken;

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
  const refreshId = demoSessions.rotate(payload.sessionId, user.id, payload.refreshId || '');
  if(!refreshId) throw new AppError('Invalid or reused refresh token', 401);
  const newPayload = { userId: user.id, email: user.email, role: user.role, sessionId: payload.sessionId };
  const accessToken = generateAccessToken(newPayload);
  const newRefreshToken = generateRefreshToken({...newPayload, refreshId});

  setSessionCookies(res, accessToken, newRefreshToken);

  res.json({ success: true });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  requireDemoOtp();
  const { email, phone } = req.body;
  const contact = email || phone;
  const query = email ? 'SELECT id FROM users WHERE email = $1 AND is_active = TRUE' : 'SELECT id FROM users WHERE phone = $1 AND is_active = TRUE';
  const result = await pool.query(query, [contact]);
  if (result.rows.length) {
    try { issueCode('reset', contact); }
    catch (err) { if (!(err instanceof AppError) || err.statusCode !== 429) throw err; }
  }
  res.json({ success: true, message: 'If the account exists, a local demonstration code was requested' });
});
export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
  const { email, phone, otp, purpose } = req.body;
  const contact = email || phone;
  if (!verification.consume(purpose, contact, otp)) throw new AppError('Invalid or expired code', 400);
  const query = email ? 'SELECT id, is_verified FROM users WHERE email = $1 AND is_active = TRUE' : 'SELECT id, is_verified FROM users WHERE phone = $1 AND is_active = TRUE';
  const result = await pool.query(query, [contact]);
  if (result.rows.length !== 1) throw new AppError('Invalid or expired code', 400);
  const user = result.rows[0];
  if (purpose === 'registration') {
    await pool.query('UPDATE users SET is_verified = TRUE, updated_at = NOW() WHERE id = $1', [user.id]);
    return res.json({success: true, message: 'Account verified'});
  }
  return res.json({success: true, message: 'Code verified', data: {resetToken: verification.grantReset(user.id)}});
});
export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, password } = req.body;
  const userId = verification.consumeReset(token);
  if (!userId) throw new AppError('Invalid, expired or already used reset token', 400);
  const passwordHash = await bcrypt.hash(password, 12);
  const updated = await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 AND is_active = TRUE', [passwordHash, userId]);
  if (updated.rowCount !== 1) throw new AppError('Reset could not be completed', 400);
  demoSessions.revokeUser(userId);
  clearSessionCookies(res);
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

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, userId]);

  demoSessions.revokeUser(userId);
  clearSessionCookies(res);
  res.json({ success: true, message: 'Password changed successfully. Sign in again.' });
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
  requireDemoOtp();
  const { email, phone } = req.body;
  const contact = email || phone;
  const query = email ? 'SELECT id FROM users WHERE email = $1 AND is_active = TRUE AND is_verified = FALSE' : 'SELECT id FROM users WHERE phone = $1 AND is_active = TRUE AND is_verified = FALSE';
  const result = await pool.query(query, [contact]);
  if (result.rows.length) {
    try { issueCode('registration', contact); }
    catch (err) { if (!(err instanceof AppError) || err.statusCode !== 429) throw err; }
  }
  res.json({success: true, message: 'If eligible, a local demonstration code was requested'});
});
export const verifyEmailPhone = asyncHandler(async (_req: AuthRequest, _res: Response) => {
  throw new AppError('Changing verified contact details is not implemented in this demonstration', 501);
});
