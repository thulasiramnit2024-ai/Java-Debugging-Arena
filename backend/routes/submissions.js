import { Router } from 'express';
import Submission from '../models/Submission.js';
import Room from '../models/Room.js';
import { authenticate, activeUser } from '../middleware/auth.js';
import { evaluateSubmission, recalculateScore } from '../services/scoring.js';
import Presence from '../models/Presence.js';

const router = Router();
router.use(authenticate, activeUser);

router.get('/', async (req, res, next) => {
  try {
    const query = { participant: req.user.id };
    if (req.query.room) query.room = req.query.room;
    res.json(await Submission.find(query).populate('question', 'number title difficulty').sort('-updatedAt'));
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const { room, question, level, line, category, description, correction, draft = true } = req.body;
    if (!room || !question || !line || !category || !description)
      return res.status(400).json({ message: 'Room, question, line, category and description are required' });
    const roomDoc = await Room.findById(room);
    if (!roomDoc) return res.status(404).json({ message: 'Room not found' });
    if (!roomDoc.participants.some(id => id.toString() === req.user.id)) return res.status(403).json({ message: 'Participant has not joined room' });
    if (!draft && roomDoc.status === 'ended') return res.status(409).json({ message: 'Competition has ended' });
    if (!draft && roomDoc.levelEndsAt && roomDoc.levelEndsAt.getTime() < Date.now())
      return res.status(409).json({ message: 'Level timer has expired' });

    let submission;
    try {
      submission = await Submission.create({ room, participant: req.user.id, question, level, line, category, description, correction, draft });
    } catch (error) {
      if (error?.code === 11000) return res.status(409).json({ message: 'Duplicate error submission' });
      throw error;
    }
    if (!draft) {
      submission.evaluation = await evaluateSubmission(submission);
      await submission.save();
      await recalculateScore(room, req.user.id);
      await Presence.findOneAndUpdate(
        { participant: req.user.id },
        { online: true, room, action: draft ? 'Saving draft' : `Submitted error on line ${line}`, question: question.toString(), lastSeen: new Date() },
        { upsert: true }
      );
      globalThis.arenaIo?.to('admins').emit('submission:new', {
        participant: req.user.id,
        room,
        question,
        line,
        category,
        status: submission.evaluation.status,
        at: new Date()
      });
    }
    res.status(201).json(submission);
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const submission = await Submission.findOneAndDelete({ _id: req.params.id, participant: req.user.id });
    if (!submission) return res.status(404).json({ message: 'Submission not found' });
    await recalculateScore(submission.room, req.user.id);
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
