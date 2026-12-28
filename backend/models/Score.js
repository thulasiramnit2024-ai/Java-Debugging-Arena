import mongoose from 'mongoose';

const scoreSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  participant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  easy: { type: Number, default: 0 },
  medium: { type: Number, default: 0 },
  hard: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  correctErrors: { type: Number, default: 0 },
  finalSubmittedAt: Date,
  history: [{ score: Number, reason: String, adjustedBy: mongoose.Schema.Types.ObjectId, at: { type: Date, default: Date.now } }]
}, { timestamps: true });

scoreSchema.index({ room: 1, participant: 1 }, { unique: true });
export default mongoose.model('Score', scoreSchema);
