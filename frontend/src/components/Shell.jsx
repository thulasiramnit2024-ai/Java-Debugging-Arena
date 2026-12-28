import { NavLink } from 'react-router-dom';
import { LayoutDashboard, DoorOpen, CodeXml, Trophy, Shield, LogOut, Bell, Search } from 'lucide-react';

export default function Shell({ user, onLogout, children }) {
  const links = [
    ['/dashboard', LayoutDashboard, 'Dashboard'],
    ['/rooms', DoorOpen, 'Rooms'],
    ['/workspace', CodeXml, 'Workspace'],
    ['/leaderboard', Trophy, 'Leaderboard']
  ];
  if (user.role === 'admin') links.push(['/admin', Shield, 'Admin']);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">J</div><div><strong>JAVA</strong><span>DEBUGGING ARENA</span></div></div>
        <nav>{links.map(([to, Icon, label]) => <NavLink key={to} to={to}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
        <button className="logout" onClick={onLogout}><LogOut size={18} /> Logout</button>
      </aside>
      <main>
        <header className="topbar">
          <div className="search"><Search size={16} /><input placeholder="Search arena..." /></div>
          <div className="top-actions"><button className="icon-button"><Bell size={18} /><i /></button><div className="avatar">{user.name?.[0] || 'U'}</div><div className="profile-name"><strong>{user.name}</strong><span>{user.participantId || 'Administrator'}</span></div></div>
        </header>
        <div className="page">{children}</div>
      </main>
    </div>
  );
}
