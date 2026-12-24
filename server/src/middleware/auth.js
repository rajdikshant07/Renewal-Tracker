import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { verifyToken } from '../utils/jwt.js';

export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required'));
  }

  const token = header.slice(7).trim();
  if (!token) {
    return next(new AppError(401, 'Authentication required'));
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return next(new AppError(401, 'Invalid or expired token'));
  }

  if (!payload?.sub) {
    return next(new AppError(401, 'Invalid or expired token'));
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return next(new AppError(401, 'Invalid or expired token'));
  }

  req.user = user;
  return next();
}
