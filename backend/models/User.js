import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  participantId: { type: String, unique: true },
  role: { type: String, enum: ['participant', 'admin'], default: 'participant' },
  avatar: String,
  blocked: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
