import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Layout() {
  const { user, checking, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            HAASTIL BITES
          </Link>
          <nav aria-label="Main">
            <NavLink to="/" end>
              Menu
            </NavLink>
            {user && <NavLink to="/orders">My orders</NavLink>}
            {user?.role === 'admin' && (
              <>
                <NavLink to="/admin/orders">Kitchen</NavLink>
                <NavLink to="/admin/menu">Edit menu</NavLink>
              </>
            )}
            {user && (
              <button type="button" className="link-button" onClick={logout}>
                Log out
              </button>
            )}
            {!user && !checking && <NavLink to="/login">Log in</NavLink>}
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
