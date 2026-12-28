import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  participant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  level: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  line: { type: Number, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  correction: String,
  draft: { type: Boolean, default: true },
  evaluation: {
    status: { type: String, enum: ['pending', 'correct', 'incorrect', 'ambiguous'], default: 'pending' },
    matchedErrorId: String,
    points: { type: Number, default: 0 },
    reason: String
  }
}, { timestamps: true });

submissionSchema.index({ room: 1, participant: 1, question: 1, line: 1, category: 1 }, { unique: true, partialFilterExpression: { draft: false } });
export default mongoose.model('Submission', submissionSchema);
