import { Router } from 'express';
import User from '../models/User.js';
import { authenticate, authorize, activeUser } from '../middleware/auth.js';
import Presence from '../models/Presence.js';

const router = Router();
router.use(authenticate, activeUser);

router.get('/presence', authorize('admin'), async (req, res, next) => {
  try {
    const cutoff = new Date(Date.now() - 2 * 60 * 1000);
    await Presence.updateMany({ lastSeen: { $lt: cutoff }, online: true }, { online: false });
    res.json(await Presence.find().populate('participant', 'name participantId').sort('-lastSeen'));
  } catch (error) { next(error); }
});

router.get('/', authorize('admin'), async (req, res, next) => {
  try {
    const term = req.query.search?.trim();
    const query = term ? { $or: [{ name: new RegExp(term, 'i') }, { email: new RegExp(term, 'i') }, { participantId: new RegExp(term, 'i') }] } : {};
    res.json(await User.find(query).sort('-createdAt'));
  } catch (error) { next(error); }
});

router.patch('/:id', authorize('admin'), async (req, res, next) => {
  try {
    const allowed = {};
    if (typeof req.body.blocked === 'boolean') allowed.blocked = req.body.blocked;
    if (req.body.role && ['participant', 'admin'].includes(req.body.role)) allowed.role = req.body.role;
    const user = await User.findByIdAndUpdate(req.params.id, allowed, { new: true });
    if (!user) return res.status(404).json({ message: 'Participant not found' });
    res.json(user);
  } catch (error) { next(error); }
});

export default router;
