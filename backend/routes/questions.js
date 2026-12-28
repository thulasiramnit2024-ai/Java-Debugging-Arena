import { Router } from 'express';
import Question from '../models/Question.js';
import AnswerKey from '../models/AnswerKey.js';
import { authenticate, authorize, activeUser } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, activeUser);

router.get('/', async (req, res, next) => {
  try {
    const { level } = req.query;
    const query = level ? { difficulty: level } : {};
    res.json(await Question.find(query).sort('number'));
  } catch (error) { next(error); }
});

router.post('/', authorize('admin'), async (req, res, next) => {
  try {
    const required = ['number', 'title', 'difficulty', 'sourceCode', 'configuredErrorCount'];
    if (required.some(field => req.body[field] === undefined)) return res.status(400).json({ message: 'Missing question fields' });
    res.status(201).json(await Question.create(req.body));
  } catch (error) { next(error); }
});

router.put('/:id', authorize('admin'), async (req, res, next) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!question) return res.status(404).json({ message: 'Question not found' });
    res.json(question);
  } catch (error) { next(error); }
});

router.delete('/:id', authorize('admin'), async (req, res, next) => {
  try {
    await AnswerKey.deleteOne({ question: req.params.id });
    await Question.findByIdAndDelete(req.params.id);
    res.status(204).end();
  } catch (error) { next(error); }
});

router.put('/:id/answer-key', authorize('admin'), async (req, res, next) => {
  try {
    const key = await AnswerKey.findOneAndUpdate(
      { question: req.params.id },
      { question: req.params.id, answers: req.body.answers || [] },
      { upsert: true, new: true, runValidators: true }
    );
    res.json({ id: key._id, answerCount: key.answers.length });
  } catch (error) { next(error); }
});

export default router;
