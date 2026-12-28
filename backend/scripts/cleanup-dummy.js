import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Room from '../models/Room.js';
import Submission from '../models/Submission.js';
import Score from '../models/Score.js';
import Presence from '../models/Presence.js';
import AnswerKey from '../models/AnswerKey.js';
import Question from '../models/Question.js';

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/java-debugging-arena');

const dummyUserEmails = [
  'aarav@demo.local',
  'neha@demo.local',
  'rohan@demo.local',
  'priya@demo.local',
  'roomtest@example.com'
];
const dummyUsers = await User.find({
  $or: [
    { email: { $in: dummyUserEmails } },
    { name: 'Tom Jerry' },
    { participantId: /^JDA-DEMO-/ }
  ]
});
const dummyUserIds = dummyUsers.map(user => user._id);

const dummyRooms = await Room.find({
  $or: [
    { code: { $in: ['JDA001', '063AC5', 'F40E20'] } },
    { name: { $in: ['Java Debugging Championship', 'King'] } }
  ]
});
const dummyRoomIds = dummyRooms.map(room => room._id);

await Promise.all([
  Submission.deleteMany({
    $or: [
      { participant: { $in: dummyUserIds } },
      { room: { $in: dummyRoomIds } }
    ]
  }),
  Score.deleteMany({
    $or: [
      { participant: { $in: dummyUserIds } },
      { room: { $in: dummyRoomIds } }
    ]
  }),
  Presence.deleteMany({ participant: { $in: dummyUserIds } })
]);

await Room.deleteMany({ _id: { $in: dummyRoomIds } });
await User.deleteMany({ _id: { $in: dummyUserIds } });

const seedQuestions = await Question.find({ number: 1 });
await AnswerKey.deleteMany({
  question: { $in: seedQuestions.map(question => question._id) },
  'answers.errorId': { $in: ['E1', 'E2'] }
});

console.log(`Removed ${dummyUsers.length} dummy participants and ${dummyRooms.length} dummy rooms.`);
await mongoose.disconnect();
