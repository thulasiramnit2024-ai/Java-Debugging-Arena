import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema({
  errorId: { type: String, required: true },
  line: { type: Number, required: true },
  lineTolerance: { type: Number, default: 0 },
  category: { type: String, required: true },
  explanation: { type: String, required: true },
  correction: String,
  acceptedPatterns: [{ type: String }],
  sourceAnchor: String
}, { _id: false });

const answerKeySchema = new mongoose.Schema({
  question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true, unique: true },
  answers: [answerSchema]
}, { timestamps: true });

export default mongoose.model('AnswerKey', answerKeySchema);
