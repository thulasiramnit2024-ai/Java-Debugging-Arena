import { Router } from 'express';
import Score from '../models/Score.js';
import { authenticate, authorize, activeUser } from '../middleware/auth.js';
import AuditLog from '../models/AuditLog.js';

const router = Router();
router.use(authenticate, activeUser);

router.get('/', async (req, res, next) => {
  try {
    const query = {};
    if (req.query.room) query.room = req.query.room;
    if (req.user.role !== 'admin') query.participant = req.user.id;
    const scores = await Score.find(query).populate('participant', 'name participantId avatar').sort({ total: -1 });
    res.json(scores);
  } catch (error) { next(error); }
});

router.post('/:id/adjust', authorize('admin'), async (req, res, next) => {
  try {
    const { field = 'total', value, reason } = req.body;
    if (!['easy', 'medium', 'hard', 'total'].includes(field) || !Number.isFinite(Number(value)) || !reason)
      return res.status(400).json({ message: 'Valid score field, value and reason are required' });
    const score = await Score.findById(req.params.id);
    if (!score) return res.status(404).json({ message: 'Score not found' });
    score[field] = Number(value);
    if (field !== 'total') score.total = score.easy + score.medium + score.hard;
    score.history.push({ score: Number(value), reason, adjustedBy: req.user.id });
    await score.save();
    await AuditLog.create({ actor: req.user.id, action: 'SCORE_ADJUSTMENT', entityType: 'Score', entityId: score._id, details: { field, value, reason }, ip: req.ip });
    res.json(score);
  } catch (error) { next(error); }
});

export default router;
