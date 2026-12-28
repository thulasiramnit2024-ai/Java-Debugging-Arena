import { useEffect, useState } from 'react';
import { Search, Trophy, ArrowUp, ArrowDown } from 'lucide-react';
import api from '../api';

export default function Leaderboard() {
  const [scores, setScores] = useState([]);
  const [search, setSearch] = useState('');
  useEffect(() => { api.get('/scores').then(r => setScores(r.data)).catch(() => setScores([])); }, []);
  const normalizedSearch = search.toLowerCase();
  const filtered = scores.filter(s => s.participant?.name?.toLowerCase().includes(normalizedSearch)
    || s.participant?.participantId?.toLowerCase().includes(normalizedSearch));
  return (
    <div><div className="page-heading"><div><p>LIVE RANKINGS</p><h1>Leaderboard</h1></div></div>
      <div className="leaderboard panel"><div className="leader-toolbar"><div className="search wide"><Search /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search participant" /></div><b className="live-dot">LIVE</b></div>
      <table><thead><tr><th>Rank</th><th>Participant</th><th>Easy</th><th>Medium</th><th>Hard</th><th>Total</th><th>Movement</th></tr></thead><tbody>{filtered.map((row, i) => <tr key={row._id}><td><span className={`rank rank-${i + 1}`}>{i + 1}</span></td><td><div className="participant"><div className="avatar small">{row.participant?.name?.[0] || 'U'}</div><div><strong>{row.participant?.name || 'Participant'}</strong><span>{row.participant?.participantId}</span></div></div></td><td>{row.easy?.toFixed(1)}</td><td>{row.medium?.toFixed(1)}</td><td>{row.hard?.toFixed(1)}</td><td><strong className="total-score">{row.total?.toFixed(1)}</strong></td><td>{i % 3 === 0 ? <ArrowUp className="up" /> : i % 3 === 1 ? <ArrowDown className="down" /> : <span>—</span>}</td></tr>)}</tbody></table>
      {!filtered.length && <div className="empty">No scores have been recorded.</div>}</div>
    </div>
  );
}
