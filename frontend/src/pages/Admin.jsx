import { useEffect, useState } from 'react';
import { Users, DoorOpen, Trophy, Activity, Plus, Play, Pause, Square, Search, Trash2 } from 'lucide-react';
import api from '../api';
import { getArenaSocket } from '../socket';

export default function Admin() {
  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);
  const [scores, setScores] = useState([]);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [presence, setPresence] = useState([]);
  const [liveSubmissions, setLiveSubmissions] = useState([]);
  const load = async () => {
    const [r, u, s] = await Promise.all([api.get('/rooms'), api.get('/users'), api.get('/scores')]);
    setRooms(r.data); setUsers(u.data); setScores(s.data);
  };
  useEffect(() => {
    load().catch(() => setMessage('Unable to load admin data'));
    api.get('/users/presence').then(r => setPresence(r.data)).catch(() => {});
    const socket = getArenaSocket();
    socket.emit('presence:subscribe');
    const onPresence = record => setPresence(previous => {
      const next = previous.filter(item => item.participant !== record.participant && item.participant?._id !== record.participant);
      return [record, ...next];
    });
    const onSubmission = record => setLiveSubmissions(previous => [record, ...previous].slice(0, 20));
    socket.on('presence:update', onPresence);
    socket.on('submission:new', onSubmission);
    return () => {
      socket.off('presence:update', onPresence);
      socket.off('submission:new', onSubmission);
    };
  }, []);
  async function createRoom(e) {
    e.preventDefault();
    try { await api.post('/rooms', { name, capacity: 100 }); setName(''); setMessage('Room created successfully'); load(); }
    catch (e) { setMessage(e.response?.data?.message || 'Unable to create room'); }
  }
  async function control(room, action) {
    await api.post(`/rooms/${room._id}/control`, { action }); setMessage(`Room ${action} action completed`); load();
  }
  async function deleteRoom(room) {
    if (!window.confirm(`Delete "${room.name}"? This will also remove its submissions and scores.`)) return;
    try {
      await api.delete(`/rooms/${room._id}`);
      setMessage(`Room "${room.name}" deleted`);
      await load();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to delete room');
    }
  }
  const cards = [
    [Users, users.length, 'Participants', 'blue'], [DoorOpen, rooms.length, 'Rooms', 'purple'],
    [Trophy, rooms.filter(r => r.status === 'ended').length, 'Completed', 'green'], [Activity, rooms.filter(r => r.status === 'active').length, 'Active now', 'orange']
  ];
  return (
    <div><div className="page-heading"><div><p>ORGANIZER CONTROL</p><h1>Admin dashboard</h1></div></div>
      {message && <div className="success">{message}</div>}
      <div className="stat-grid">{cards.map(([Icon, value, label, color]) => <div className="stat-card" key={label}><div className={`stat-icon ${color}`}><Icon /></div><div><span>{label}</span><strong>{value}</strong></div></div>)}</div>
      <div className="admin-grid"><section className="panel"><div className="panel-head"><div><span>ROOM MANAGEMENT</span><h3>Create competition room</h3></div></div><form className="inline-form" onSubmit={createRoom}><input required value={name} onChange={e => setName(e.target.value)} placeholder="Competition room name" /><button className="primary"><Plus /> Create</button></form>
        <div className="admin-room-list">{rooms.map(room => <div className="admin-room" key={room._id}><div><strong>{room.name}</strong><span>{room.code} · {room.participants?.length || 0} participants</span></div><div className="room-actions"><button title="Start" onClick={() => control(room, 'start')}><Play /></button><button title="Pause" onClick={() => control(room, 'pause')}><Pause /></button><button title="End" onClick={() => control(room, 'end')}><Square /></button><button className="delete" title="Delete room" onClick={() => deleteRoom(room)}><Trash2 /></button></div></div>)}</div></section>
        <section className="panel"><div className="panel-head"><div><span>PARTICIPANTS</span><h3>Registered users</h3></div><div className="search"><Search /><input placeholder="Search" /></div></div><div className="admin-users">{users.slice(0, 8).map(user => <div key={user._id}><div className="avatar small">{user.name?.[0]}</div><div><strong>{user.name}</strong><span>{user.participantId}</span></div><b className={user.blocked ? 'blocked' : 'status active'}>{user.blocked ? 'Blocked' : user.role}</b></div>)}</div></section>
      </div>
      <section className="panel live-monitor">
        <div className="panel-head"><div><span>REAL-TIME MONITOR</span><h3>Participant activity</h3></div><b className="live-dot">LIVE</b></div>
        <div className="presence-list">{presence.filter(item => item.participantId || item.participant?.participantId).map(item => {
          const participant = item.participant?.name ? item.participant : null;
          return <div className="presence-row" key={item._id || item.participant}>
            <div className="avatar small">{(item.name || participant?.name)?.[0] || 'U'}</div>
            <div className="presence-person"><strong>{item.name || participant?.name || 'Participant'}</strong><span>{item.participantId || participant?.participantId}</span></div>
            <div className="presence-status"><b className={item.online ? 'online' : 'offline'}>{item.online ? 'Online' : 'Offline'}</b><span>{item.action}</span></div>
            <div className="presence-location"><span>{item.roomName || 'No room'}</span><strong>{item.question || item.page}</strong></div>
          </div>;
        })}{!presence.length && <div className="empty">No participant activity recorded yet.</div>}</div>
      </section>
      {liveSubmissions.length > 0 && <section className="panel live-feed"><div className="panel-head"><div><span>SUBMISSION FEED</span><h3>Latest participant attempts</h3></div></div>{liveSubmissions.map((item, index) => <div className="feed-row" key={`${item.participant}-${item.at}-${index}`}><b>{item.status}</b><span>Participant: {item.participant}</span><span>Line {item.line}</span><span>{item.category}</span></div>)}</section>}
    </div>
  );
}
