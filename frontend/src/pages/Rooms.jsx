import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Lock, DoorOpen, Search } from 'lucide-react';
import api from '../api';
import { getArenaSocket } from '../socket';

export default function Rooms({ user }) {
  const [rooms, setRooms] = useState([]);
  const [query, setQuery] = useState('');
  const [password, setPassword] = useState({});
  const [roomCode, setRoomCode] = useState('');
  const [joiningPassword, setJoiningPassword] = useState('');
  const [message, setMessage] = useState('');
  const [joining, setJoining] = useState(false);
  const navigate = useNavigate();
  const load = () => api.get('/rooms').then(r => setRooms(r.data)).catch(() => setRooms([]));
  useEffect(() => {
    load();
  }, []);

  async function joinByCode(e) {
    e.preventDefault();
    setMessage('');
    setJoining(true);
    try {
      const { data } = await api.post('/rooms/join-code', { code: roomCode, password: joiningPassword });
      const room = data.room;
      getArenaSocket().emit('presence:update', {
        participantId: user.participantId,
        page: `/workspace/${room._id}`,
        room: room._id,
        roomName: room.name,
        action: 'Joined room and entered workspace'
      });
      setMessage(`Successfully joined ${room.name}`);
      navigate(`/workspace/${room._id}`);
    } catch (e) {
      const response = e.response?.data;
      if (response?.room?._id) {
        setMessage(`You are already joined to ${response.room.name}`);
        navigate(`/workspace/${response.room._id}`);
      } else {
        setMessage(response?.message || 'Unable to join room');
      }
    } finally {
      setJoining(false);
    }
  }
  return (
    <div>
      <div className="page-heading"><div><p>COMPETITION ROOMS</p><h1>Find your arena</h1></div></div>
      {message && <div className={message.startsWith('Successfully') ? 'success' : 'error'}>{message}</div>}
      <form className="join-code-panel panel" onSubmit={joinByCode}>
        <div><span>ROOM INVITATION</span><h3>Enter the code shared by the admin</h3></div>
        <input required value={roomCode} onChange={e => setRoomCode(e.target.value.toUpperCase())} placeholder="Enter room code" />
        <input type="password" value={joiningPassword} onChange={e => setJoiningPassword(e.target.value)} placeholder="Room password (if required)" />
        <button className="primary" disabled={joining}>{joining ? 'Joining...' : 'Join with code'}</button>
      </form>
      <div className="rooms-toolbar"><div className="search wide"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search available rooms" /></div></div>
      <div className="rooms-grid">{rooms.filter(r => `${r.name} ${r.code}`.toLowerCase().includes(query.toLowerCase())).map(room => <article className="room-card panel" key={room._id}>
        <div className="room-card-top"><div className="room-symbol"><DoorOpen /></div><b className={`status ${room.status}`}>{room.status}</b></div>
        <h3>{room.name}</h3><div className="room-meta"><span><Users /> {room.participants?.length || 0}/{room.capacity}</span><span><Lock /> {room.passwordHash ? 'Protected' : 'Open'}</span></div>
      </article>)}</div>
      {!rooms.length && <div className="panel empty-state"><DoorOpen /><h3>No rooms available</h3><p>The organizer has not opened any competition rooms.</p></div>}
    </div>
  );
}
