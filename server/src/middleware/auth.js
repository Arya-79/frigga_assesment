import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export const signToken = (userId) =>
  jwt.sign({}, env.jwtSecret, { subject: String(userId), expiresIn: '7d', algorithm: 'HS256' });

export async function requireAuth(req, _res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new AppError(401, 'Please log in');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'Your session has expired, please log in again');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, 'Please log in');
  req.user = user;
  next();
}
