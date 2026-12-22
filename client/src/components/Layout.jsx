import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">Placement Tracker</Link>
        <div className="topbar-user">
          <span>{user.name}</span>
          <button type="button" className="link-button" onClick={logout}>Log out</button>
        </div>
      </header>
      <main>{children}</main>
    </>
  );
}
