import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true, uppercase: true },
  passwordHash: { type: String, select: false },
  capacity: { type: Number, default: 100, min: 1 },
  status: { type: String, enum: ['draft', 'open', 'waiting', 'active', 'paused', 'ended'], default: 'draft' },
  currentLevel: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
  startTime: Date,
  durations: {
    easy: { type: Number, default: 30 },
    medium: { type: Number, default: 45 },
    hard: { type: Number, default: 45 }
  },
  levelStartedAt: Date,
  levelEndsAt: Date,
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

export default mongoose.model('Room', roomSchema);
