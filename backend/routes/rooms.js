import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import Room from '../models/Room.js';
import Presence from '../models/Presence.js';
import Submission from '../models/Submission.js';
import Score from '../models/Score.js';
import { authenticate, authorize, activeUser } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, activeUser);

router.get('/', async (req, res, next) => {
  try {
    const rooms = await Room.find().select('-passwordHash').populate('participants', 'name participantId avatar');
    if (req.user.role === 'admin') return res.json(rooms);
    res.json(rooms.map(room => {
      const visible = room.toObject();
      delete visible.code;
      return visible;
    }));
  } catch (error) { next(error); }
});

router.post('/join-code', async (req, res, next) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ message: 'Room code is required' });
    const room = await Room.findOne({ code }).select('+passwordHash');
    if (!room) return res.status(404).json({ message: 'Invalid room code' });
    if (!['open', 'waiting', 'active'].includes(room.status)) return res.status(400).json({ message: 'Room is not accepting participants' });
    if (room.participants.length >= room.capacity) return res.status(409).json({ message: 'Room is full' });
    if (room.passwordHash && !(await bcrypt.compare(req.body.password || '', room.passwordHash)))
      return res.status(401).json({ message: 'Incorrect room password' });
    if (room.participants.some(id => id.toString() === req.user.id)) {
      const joinedRoom = await Room.findById(room._id).select('-passwordHash').populate('participants', 'name participantId avatar');
      const visible = joinedRoom.toObject();
      delete visible.code;
      return res.status(409).json({ message: 'Already joined this room', room: visible });
    }
    room.participants.push(req.user.id);
    await room.save();
    await Presence.findOneAndUpdate(
      { participant: req.user.id },
      { online: true, room: room._id, roomName: room.name, page: `/workspace/${room._id}`, action: 'Joined room', lastSeen: new Date() },
      { upsert: true }
    );
    const joinedRoom = await Room.findById(room._id).select('-passwordHash').populate('participants', 'name participantId avatar');
    const visible = joinedRoom.toObject();
    delete visible.code;
    globalThis.arenaIo?.to('admins').emit('presence:update', {
      participant: req.user.id,
      name: req.currentUser.name,
      participantId: req.currentUser.participantId,
      online: true,
      room: room._id,
      roomName: room.name,
      page: `/workspace/${room._id}`,
      action: 'Joined room',
      lastSeen: new Date()
    });
    res.json({ message: 'Joined room', room: visible });
  } catch (error) { next(error); }
});

router.post('/', authorize('admin'), async (req, res, next) => {
  try {
    const { name, capacity = 100, password, startTime, durations } = req.body;
    if (!name) return res.status(400).json({ message: 'Room name is required' });
    let code;
    do { code = crypto.randomBytes(3).toString('hex').toUpperCase(); } while (await Room.exists({ code }));
    const passwordHash = password ? await bcrypt.hash(password, 10) : undefined;
    const room = await Room.create({ name, code, capacity, passwordHash, startTime, durations, createdBy: req.user.id, status: 'open' });
    res.status(201).json({ ...room.toObject(), passwordHash: undefined });
  } catch (error) { next(error); }
});

router.post('/:id/join', async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id).select('+passwordHash');
    if (!room) return res.status(404).json({ message: 'Room not found' });
    if (!req.body.code || String(req.body.code).trim().toUpperCase() !== room.code)
      return res.status(403).json({ message: 'Enter the room code shared by the admin' });
    if (!['open', 'waiting', 'active'].includes(room.status)) return res.status(400).json({ message: 'Room is not accepting participants' });
    if (room.participants.length >= room.capacity) return res.status(409).json({ message: 'Room is full' });
    if (room.passwordHash && !(await bcrypt.compare(req.body.password || '', room.passwordHash)))
      return res.status(401).json({ message: 'Incorrect room password' });
    if (room.participants.some(id => id.toString() === req.user.id)) return res.status(409).json({ message: 'Already joined this room' });
    room.participants.push(req.user.id);
    await room.save();
    await Presence.findOneAndUpdate(
      { participant: req.user.id },
      { online: true, room: room._id, roomName: room.name, page: `/workspace/${room._id}`, action: 'Joined room', lastSeen: new Date() },
      { upsert: true }
    );
    globalThis.arenaIo?.to('admins').emit('presence:update', {
      participant: req.user.id,
      name: req.currentUser.name,
      participantId: req.currentUser.participantId,
      online: true,
      room: room._id,
      roomName: room.name,
      page: `/workspace/${room._id}`,
      action: 'Joined room',
      lastSeen: new Date()
    });
    res.json({ message: 'Joined room', room: await Room.findById(room._id).select('-passwordHash').populate('participants', 'name participantId avatar') });
  } catch (error) { next(error); }
});

router.post('/:id/control', authorize('admin'), async (req, res, next) => {
  try {
    const { action } = req.body;
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    const now = new Date();
    if (action === 'start') {
      room.status = 'active';
      room.levelStartedAt = now;
      room.levelEndsAt = new Date(now.getTime() + room.durations.easy * 60000);
    } else if (action === 'pause') room.status = 'paused';
    else if (action === 'resume') room.status = 'active';
    else if (action === 'end') room.status = 'ended';
    else if (action === 'close') room.status = 'draft';
    else if (action === 'waiting') room.status = 'waiting';
    else if (action === 'next-level') {
      if (room.currentLevel === 'easy') room.currentLevel = 'medium';
      else if (room.currentLevel === 'medium') room.currentLevel = 'hard';
      else return res.status(400).json({ message: 'Competition is already on the final level' });
      room.levelStartedAt = now;
      room.levelEndsAt = new Date(now.getTime() + room.durations[room.currentLevel] * 60000);
    } else if (action === 'extend') {
      const minutes = Math.max(1, Number(req.body.minutes || 5));
      if (room.levelEndsAt) room.levelEndsAt = new Date(room.levelEndsAt.getTime() + minutes * 60000);
    } else return res.status(400).json({ message: 'Unknown room action' });
    await room.save();
    res.json(room);
  } catch (error) { next(error); }
});

router.delete('/:id/participants/:participantId', authorize('admin'), async (req, res, next) => {
  try {
    await Room.findByIdAndUpdate(req.params.id, { $pull: { participants: req.params.participantId } });
    res.status(204).end();
  } catch (error) { next(error); }
});

router.delete('/:id', authorize('admin'), async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });
    await Promise.all([
      Submission.deleteMany({ room: room._id }),
      Score.deleteMany({ room: room._id }),
      room.deleteOne()
    ]);
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
