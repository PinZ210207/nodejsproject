import { Router } from 'express';
import { registerUser, loginUser, getMe } from '../controllers/authController.js';
import requireAuth from '../middleware/auth.js';

const router = Router();


router.post('/register', registerUser);
router.post('/login', loginUser);




export default router;
