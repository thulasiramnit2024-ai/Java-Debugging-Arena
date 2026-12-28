import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, Bug, CheckCircle2, Clock3, Play, ArrowUpRight } from 'lucide-react';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler } from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import api from '../api';

ChartJS.register(ArcElement, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

export default function Dashboard({ user }) {
  const [scores, setScores] = useState([]);
  const [rooms, setRooms] = useState([]);
  const navigate = useNavigate();
  useEffect(() => {
    Promise.all([api.get('/scores'), api.get('/rooms')]).then(([s, r]) => { setScores(s.data); setRooms(r.data); }).catch(() => {});
  }, []);
  const score = scores[0] || { easy: 0, medium: 0, hard: 0, total: 0, correctErrors: 0 };
  const stats = [
    [Trophy, 'Total score', `${score.total}`, '/ 300', 'blue'],
    [Bug, 'Errors found', `${score.correctErrors}`, 'verified', 'purple'],
    [CheckCircle2, 'Levels done', `${[score.easy, score.medium, score.hard].filter(s => s > 0).length}`, '/ 3', 'green'],
    [Clock3, 'Active rooms', rooms.filter(r => r.status === 'active').length, 'available', 'orange']
  ];
  return (
    <div>
      <div className="page-heading"><div><p>PARTICIPANT DASHBOARD</p><h1>Welcome back, {user.name?.split(' ')[0]} <span>👋</span></h1></div><button className="primary" onClick={() => navigate('/rooms')}><Play size={16} /> Start Competition</button></div>
      <div className="stat-grid">{stats.map(([Icon, label, value, suffix, color]) => <div className="stat-card" key={label}><div className={`stat-icon ${color}`}><Icon /></div><div><span>{label}</span><strong>{value} <small>{suffix}</small></strong></div></div>)}</div>
      <div className="dashboard-grid">
        <section className="panel level-progress"><div className="panel-head"><div><span>OVERALL PROGRESS</span><h3>Competition levels</h3></div><ArrowUpRight /></div>
          {[['Easy', score.easy, 70], ['Medium', score.medium, 37], ['Hard', score.hard, 30]].map(([name, value, count]) => <div className="level-row" key={name}><div className="level-ring">{Math.round(value)}%</div><div><strong>{name} Level</strong><span>{count} intentional errors</span><div className="progress"><i style={{ width: `${value}%` }} /></div></div></div>)}
        </section>
        <section className="panel chart-card"><div className="panel-head"><div><span>PERFORMANCE</span><h3>Score breakdown</h3></div></div><div className="doughnut"><Doughnut data={{ labels: ['Easy', 'Medium', 'Hard'], datasets: [{ data: [score.easy, score.medium, score.hard], backgroundColor: ['#4f83ff', '#9b62ff', '#32c6a0'], borderWidth: 0 }] }} options={{ cutout: '72%', plugins: { legend: { position: 'bottom', labels: { color: '#9ba8c2', boxWidth: 8, usePointStyle: true } } } }} /></div></section>
        <section className="panel room-card"><div className="panel-head"><div><span>COMPETITION</span><h3>Recent rooms</h3></div></div>{rooms.slice(0, 4).map(room => <button className="room-row" key={room._id} onClick={() => navigate(`/rooms`)}><div className="room-code">{String(room.name || 'Room').slice(0, 2).toUpperCase()}</div><div><strong>{room.name}</strong><span>{room.participants?.length || 0} participants</span></div><b className={`status ${room.status}`}>{room.status}</b></button>)}{!rooms.length && <div className="empty">No rooms are available yet.</div>}</section>
      </div>
    </div>
  );
}
