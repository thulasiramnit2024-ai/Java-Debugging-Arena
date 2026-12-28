import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired session' });
  }
}

export function authorize(...roles) {
  return (req, res, next) => roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: 'Insufficient permissions' });
}

export async function activeUser(req, res, next) {
  const user = await User.findById(req.user.id);
  if (!user || user.blocked) return res.status(403).json({ message: 'Account unavailable' });
  req.currentUser = user;
  next();
}
