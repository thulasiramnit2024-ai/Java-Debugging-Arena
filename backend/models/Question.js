import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  number: { type: Number, required: true, min: 1, max: 10 },
  title: { type: String, required: true },
  description: String,
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  sourceCode: { type: String, required: true },
  configuredErrorCount: { type: Number, required: true, min: 1 },
  categories: [{ type: String }],
  editable: { type: Boolean, default: false },
  assignmentRule: { type: String, default: 'all' }
}, { timestamps: true });

questionSchema.index({ number: 1 }, { unique: true });
export default mongoose.model('Question', questionSchema);
