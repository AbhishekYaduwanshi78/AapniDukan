import { Request, Response } from 'express';
import { pool } from '../db/pool';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

export const getNotifications = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { page = 1, limit = 20, unreadOnly } = req.query;

  const offset = (Number(page) - 1) * Number(limit);
  const conditions = ['user_id = $1'];
  const params: any[] = [userId];
  let paramCount = 2;

  if (unreadOnly === 'true') {
    conditions.push('is_read = FALSE');
  }

  const whereClause = conditions.join(' AND ');

  const countResult = await pool.query(`SELECT COUNT(*) as total FROM notifications WHERE ${whereClause}`, params);
  const total = parseInt(countResult.rows[0].total);

  const result = await pool.query(
    `SELECT * FROM notifications WHERE ${whereClause} ORDER BY created_at DESC LIMIT $${paramCount++} OFFSET $${paramCount++}`,
    [...params, Number(limit), offset]
  );

  res.json({
    success: true,
    data: { notifications: result.rows },
    meta: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
  });
});

export const markAsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const result = await pool.query(
    'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Notification not found', 404);
  }

  res.json({ success: true, message: 'Marked as read' });
});

export const markAllAsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  await pool.query('UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE user_id = $1 AND is_read = FALSE', [userId]);

  res.json({ success: true, message: 'All notifications marked as read' });
});

export const getUnreadCount = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const result = await pool.query('SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = FALSE', [userId]);

  res.json({ success: true, data: { count: parseInt(result.rows[0].count) } });
});

export const deleteNotification = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  const result = await pool.query('DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]);
  
  if (result.rows.length === 0) {
    throw new AppError('Notification not found', 404);
  }

  res.json({ success: true, message: 'Notification deleted' });
});