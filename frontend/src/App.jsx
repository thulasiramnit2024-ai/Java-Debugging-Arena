import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import api from './api';
import Shell from './components/Shell';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Rooms from './pages/Rooms';
import Workspace from './pages/Workspace';
import Leaderboard from './pages/Leaderboard';
import Admin from './pages/Admin';
import { closeArenaSocket, getArenaSocket } from './socket';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('jda_user') || 'null'));
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user) return;
    const socket = getArenaSocket();
    socket.emit('presence:update', {
      participantId: user.participantId,
      page: location.pathname,
      action: location.pathname === '/dashboard' ? 'Viewing dashboard'
        : location.pathname === '/rooms' ? 'Browsing competition rooms'
        : location.pathname === '/leaderboard' ? 'Viewing leaderboard'
        : location.pathname.startsWith('/workspace') ? 'Working in debugging workspace'
        : location.pathname === '/admin' ? 'Monitoring participants' : 'Browsing website'
    });
  }, [user, location.pathname]);

  function login(data) {
    localStorage.setItem('jda_token', data.token);
    localStorage.setItem('jda_user', JSON.stringify(data.user));
    setUser(data.user);
  }
  function logout() {
    closeArenaSocket();
    localStorage.clear();
    setUser(null);
    navigate('/login');
  }
  if (!user) return <Routes><Route path="*" element={<Login onLogin={login} />} /></Routes>;

  return (
    <Shell user={user} onLogout={logout}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Dashboard user={user} />} />
        <Route path="/rooms" element={<Rooms user={user} />} />
        <Route path="/workspace/:roomId?" element={<Workspace user={user} />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        {user.role === 'admin' && <Route path="/admin" element={<Admin />} />}
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </Shell>
  );
}
