import AnswerKey from '../models/AnswerKey.js';
import Submission from '../models/Submission.js';
import Question from '../models/Question.js';
import Score from '../models/Score.js';

export function textMatches(description, answer) {
  const text = String(description || '').toLowerCase();
  if (!text) return false;
  const patterns = [answer.explanation, answer.correction, ...(answer.acceptedPatterns || [])].filter(Boolean);
  return patterns.some(pattern => {
    const patternText = String(pattern).toLowerCase();
    if (text.includes(patternText)) return true;
    const stopWords = new Set(['the', 'and', 'with', 'from', 'that', 'this', 'for', 'are', 'was', 'should', 'would', 'missing']);
    const words = value => value.split(/\W+/).map(word => word.replace(/s$/, '').replace(/ed$/, '')).filter(word => word.length > 3 && !stopWords.has(word));
    const textWords = new Set(words(text));
    const patternWords = words(patternText);
    const matched = patternWords.filter(word => textWords.has(word)).length;
    return matched >= Math.min(2, patternWords.length);
  });
}

export async function evaluateSubmission(submission) {
  const key = await AnswerKey.findOne({ question: submission.question });
  if (!key) return { status: 'pending', points: 0, reason: 'Answer key not configured' };

  const matches = key.answers.filter(answer =>
    Number(submission.line) >= answer.line - (answer.lineTolerance || 0) &&
    Number(submission.line) <= answer.line + (answer.lineTolerance || 0) &&
    (!answer.category || answer.category === submission.category));

  if (!matches.length) return { status: 'incorrect', points: 0, reason: 'No matching private answer' };
  for (const answer of matches) {
    if (textMatches(submission.description, answer)) {
      const duplicate = await Submission.findOne({
        room: submission.room,
        participant: submission.participant,
        'evaluation.status': 'correct',
        'evaluation.matchedErrorId': answer.errorId,
        _id: { $ne: submission._id }
      });
      if (duplicate) return { status: 'incorrect', points: 0, matchedErrorId: answer.errorId, reason: 'Duplicate error credit' };
      return { status: 'correct', points: 1, matchedErrorId: answer.errorId, reason: 'Matched private answer key' };
    }
  }
  return { status: 'ambiguous', points: 0, reason: 'Line/category matched but explanation needs review' };
}

export async function recalculateScore(roomId, participantId) {
  const questions = await Question.find();
  const totals = { easy: 0, medium: 0, hard: 0 };
  const correctErrors = await Submission.countDocuments({
    room: roomId, participant: participantId, draft: false, 'evaluation.status': 'correct'
  });

  for (const level of ['easy', 'medium', 'hard']) {
    const levelQuestions = questions.filter(q => q.difficulty === level);
    const intentionalErrors = levelQuestions.reduce((sum, q) => sum + q.configuredErrorCount, 0);
    const levelCorrect = await Submission.countDocuments({
      room: roomId, participant: participantId, level, draft: false, 'evaluation.status': 'correct'
    });
    totals[level] = intentionalErrors ? Number(((levelCorrect / intentionalErrors) * 100).toFixed(2)) : 0;
  }
  const total = totals.easy + totals.medium + totals.hard;
  await Score.findOneAndUpdate(
    { room: roomId, participant: participantId },
    { easy: totals.easy, medium: totals.medium, hard: totals.hard, total, correctErrors },
    { upsert: true, new: true }
  );
  return { ...totals, total, correctErrors };
}
