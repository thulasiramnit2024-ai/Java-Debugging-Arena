import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Question from '../models/Question.js';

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
if (!admin) throw new Error('Admin account was not created');

console.log('Seeded question assignments. Configure private answer keys through the admin API.');
await mongoose.disconnect();
