import { Router } from 'express';
import axios from 'axios';
import { authenticate, activeUser } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, activeUser);

router.post('/', async (req, res, next) => {
  try {
    const { sourceCode, stdin = '' } = req.body;
    if (!process.env.JUDGE0_KEY) return res.status(503).json({ message: 'Judge0 is not configured. Set JUDGE0_KEY and JUDGE0_HOST.' });
    if (!sourceCode || sourceCode.length > 20000) return res.status(400).json({ message: 'Valid Java source under 20 KB is required' });
    const response = await axios.post(`${process.env.JUDGE0_URL}/submissions?base64_encoded=false&wait=true`, {
      source_code: sourceCode,
      language_id: 62,
      stdin,
      cpu_time_limit: 2,
      memory_limit: 128000
    }, {
      headers: { 'X-RapidAPI-Key': process.env.JUDGE0_KEY, 'X-RapidAPI-Host': process.env.JUDGE0_HOST }
    });
    res.json(response.data);
  } catch (error) {
    if (error.response) return res.status(error.response.status).json({ message: 'Code execution provider error' });
    next(error);
  }
});

export default router;
