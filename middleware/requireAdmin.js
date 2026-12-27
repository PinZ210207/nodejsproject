import User from '../models/User.js';
import { httpError } from '../utils/http.js';

export default async function requireAdmin(req, res, next) {
  const user = await User.findById(req.user.id);
  if (user?.role !== 'admin') return next(httpError(403, 'Admins only.'));
  next();
}