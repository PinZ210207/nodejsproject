import jwt from 'jsonwebtoken';
import { httpError } from '../utils/http.js';



const requireAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(httpError(401, 'Log in first.'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub };
    next();
  } catch {
    next(httpError(401, 'Your token is invalid or has expired. Log in again'));
  }
};

export default requireAuth;
