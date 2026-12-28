import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password || ''))
      return res.status(400).json({ message: 'Name and a strong 8-character password are required' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
    const passwordHash = await bcrypt.hash(password, 12);
    const participantId = `JDA-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
    const user = await User.create({ name, email, passwordHash, participantId });
    const token = sign(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email?.toLowerCase() }).select('+passwordHash');
    if (!user || user.blocked || !(await bcrypt.compare(password || '', user.passwordHash)))
      return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (error) { next(error); }
});

function sign(user) {
  return jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '8h' });
}
function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role, participantId: user.participantId, avatar: user.avatar };
}

export default router;
