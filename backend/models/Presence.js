import mongoose from 'mongoose';

const presenceSchema = new mongoose.Schema({
  participant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: String,
  participantId: String,
  online: { type: Boolean, default: false },
  page: { type: String, default: '/dashboard' },
  room: String,
  roomName: String,
  question: String,
  action: { type: String, default: 'Viewing dashboard' },
  lastSeen: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('Presence', presenceSchema);
