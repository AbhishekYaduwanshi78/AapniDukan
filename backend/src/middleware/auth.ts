import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { pool } from '../db/pool';
import { User } from '@aapnidukan/shared';
import { demoSessions } from '../security/demo';

export interface AuthRequest extends Request {
  user?: User;
}

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  sessionId: string;
  refreshId?: string;
}

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.accessExpiry });
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwt.refreshSecret, { expiresIn: config.jwt.refreshExpiry });
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, config.jwt.secret, {algorithms: ['HS256']}) as TokenPayload;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, config.jwt.refreshSecret, {algorithms: ['HS256']}) as TokenPayload;
  } catch {
    return null;
  }
}

export async function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined) || req.cookies?.accessToken;

  if (!token) {
    return res.status(401).json({ success: false, error: 'Access token required' });
  }

  const payload = verifyAccessToken(token);
  if (!payload || !demoSessions.active(payload.sessionId, payload.userId)) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }

  try {
  const result = await pool.query('SELECT id, email, phone, name, role, is_verified, is_active, created_at, updated_at FROM users WHERE id = $1', [payload.userId]);
  
  if (result.rows.length === 0) {
    return res.status(403).json({ success: false, error: 'User not found' });
  }

  const user = result.rows[0];
  if (!user.is_active) {
    return res.status(403).json({ success: false, error: 'Account deactivated' });
  }

  req.user = {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.name,
    passwordHash: '',
    role: user.role,
    isVerified: user.is_verified,
    isActive: user.is_active,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };

  next();
  } catch (err) { next(err); }
}

export function authorizeRoles(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Insufficient permissions' });
    }
    next();
  };
}

export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined) || req.cookies?.accessToken;

  if (!token) {
    return next();
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    return next();
  }

  authenticateToken(req, res, next);
}