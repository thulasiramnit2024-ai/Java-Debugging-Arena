import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Question from '../models/Question.js';
import AnswerKey from '../models/AnswerKey.js';
import Room from '../models/Room.js';
import Score from '../models/Score.js';
import Submission from '../models/Submission.js';
import Presence from '../models/Presence.js';

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/java-debugging-arena');

const email = 'admin@javaarena.local';
const password = 'Admin123!';
const existing = await User.findOne({ email });
if (!existing) {
  await User.create({
    name: 'Arena Administrator',
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'admin',
    participantId: 'JDA-ADMIN'
  });
  console.log(`Created admin ${email} / ${password}`);
} else {
  console.log(`Admin already exists: ${email}`);
}

const counts = [15, 17, 18, 20, 10, 12, 15, 10, 10, 10];
const levels = ['easy', 'easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'hard', 'hard', 'hard'];
for (let i = 0; i < 10; i++) {
  const number = i + 1;
  await Question.findOneAndUpdate(
    { number },
    {
      number,
      title: `Debugging Challenge ${number}`,
      description: 'Identify each intentional Java error by exact source line, category, and explanation.',
      difficulty: levels[i],
      sourceCode: `public class Challenge${number} {\n    public static void main(String[] args) {\n        int count = 10;\n        if (count > 5) {\n            System.out.println(\"Challenge ${number}\");\n        }\n    }\n}`,
      configuredErrorCount: counts[i],
      categories: ['Syntax Errors', 'Compilation Errors', 'Logical Errors', 'Runtime Errors', 'Data Type Errors', 'Other Java Errors']
    },
    { upsert: true, setDefaultsOnInsert: true, new: true }
  );
}

const admin = await User.findOne({ email });
if (admin) {
  let room = await Room.findOne({ code: 'JDA001' });
  if (!room) {
    room = await Room.create({
      name: 'Java Debugging Championship',
      code: 'JDA001',
      capacity: 100,
      status: 'open',
      currentLevel: 'easy',
      durations: { easy: 30, medium: 45, hard: 45 },
      participants: [],
      createdBy: admin._id
    });
  }

  const dummyParticipants = [
    ['Aarav Shah', 'aarav@demo.local', 'JDA-DEMO-001'],
    ['Neha Patel', 'neha@demo.local', 'JDA-DEMO-002'],
    ['Rohan Mehta', 'rohan@demo.local', 'JDA-DEMO-003'],
    ['Priya Singh', 'priya@demo.local', 'JDA-DEMO-004']
  ];
  const participants = [];
  for (const [name, demoEmail, participantId] of dummyParticipants) {
    let user = await User.findOne({ email: demoEmail });
    if (!user) {
      user = await User.create({
        name,
        email: demoEmail,
        passwordHash: await bcrypt.hash('Demo1234!', 12),
        participantId,
        role: 'participant'
      });
    }
    participants.push(user);
  }

  room.participants = participants.map(user => user._id);
  room.status = 'active';
  room.levelStartedAt = new Date();
  room.levelEndsAt = new Date(Date.now() + 30 * 60000);
  await room.save();

  const easyQuestion = await Question.findOne({ difficulty: 'easy', number: 1 });
  if (easyQuestion) {
    await AnswerKey.findOneAndUpdate(
      { question: easyQuestion._id },
      {
        question: easyQuestion._id,
        answers: [
          { errorId: 'E1', line: 3, category: 'Data Type Errors', explanation: 'Missing semicolon', correction: 'Add a semicolon', acceptedPatterns: ['semicolon'] },
          { errorId: 'E2', line: 4, category: 'Logical Errors', explanation: 'Incorrect comparison', correction: 'Correct the condition', acceptedPatterns: ['condition'] }
        ]
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  await Submission.deleteMany({ room: room._id });
  for (let i = 0; i < participants.length; i++) {
    const participant = participants[i];
    const correct = i >= 1;
    await Submission.create({
      room: room._id,
      participant: participant._id,
      question: easyQuestion._id,
      level: 'easy',
      line: 3,
      category: 'Data Type Errors',
      description: correct ? 'Missing semicolon on this line' : 'Incorrect print message',
      correction: 'Add the missing semicolon',
      draft: false,
      evaluation: correct
        ? { status: 'correct', matchedErrorId: 'E1', points: 1, reason: 'Matched private answer key' }
        : { status: 'incorrect', points: 0, reason: 'No matching private answer' }
    });
  }

  const demoScores = [
    [88.57, 72.97, 66.67, 228.21, 24],
    [82.86, 75.68, 73.33, 231.87, 26],
    [74.29, 70.27, 60.00, 204.56, 21],
    [91.43, 81.08, 76.67, 249.18, 31]
  ];
  await Score.deleteMany({ room: room._id });
  for (let i = 0; i < participants.length; i++) {
    const [easy, medium, hard, total, correctErrors] = demoScores[i];
    await Score.create({
      room: room._id,
      participant: participants[i]._id,
      easy,
      medium,
      hard,
      total,
      correctErrors
    });
  }

  await Presence.deleteMany({ participant: { $in: participants.map(user => user._id) } });
  for (let i = 0; i < participants.length; i++) {
    await Presence.create({
      participant: participants[i]._id,
      name: participants[i].name,
      participantId: participants[i].participantId,
      online: i < 3,
      page: i < 3 ? `/workspace/${room._id}` : '/dashboard',
      room: i < 3 ? room._id.toString() : '',
      roomName: i < 3 ? room.name : '',
      question: i < 3 ? 'Question 1' : '',
      action: i === 0 ? 'Writing an error explanation on line 3' : i === 1 ? 'Submitted line 4 for evaluation' : i === 2 ? 'Viewing Easy question 1' : 'Viewing dashboard',
      lastSeen: new Date()
    });
  }

  console.log('Seeded room JDA001: Java Debugging Championship');
  console.log('Dummy participants: aarav@demo.local, neha@demo.local, rohan@demo.local, priya@demo.local');
  console.log('Dummy password: Demo1234!');
}

console.log('Seeded question assignments. Configure private answer keys through the admin API.');
await mongoose.disconnect();
