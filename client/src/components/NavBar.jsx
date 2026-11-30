import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FiMenu, FiUser, FiX } from 'react-icons/fi';
import { logout } from '../redux/Slices/AuthSlice';

export function Brand() {
  return <Link to="/" className="brand" aria-label="Apex Drive home"><span className="brand-mark" aria-hidden="true"><i /><i /></span><span>APEX<span className="brand-drive">DRIVE</span></span></Link>;
}

export function NavBar({ openLogin }) {
  const [open, setOpen] = useState(false);
  const user = useSelector(state => state.auth.user);
  const dispatch = useDispatch();
  const close = () => setOpen(false);

  return <header className="site-header"><div className="shell navbar">
    <Brand />
    <button className="icon-button mobile-nav" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="site-navigation" aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <FiX /> : <FiMenu />}</button>
    <nav id="site-navigation" className={`site-navigation ${open ? 'is-open' : ''}`} aria-label="Main navigation">
      <div className="nav-links">
        <NavLink to="/" end onClick={close}>Home</NavLink>
        <NavLink to="/cars" onClick={close}>Explore fleet</NavLink>
        <NavLink to="/my-bookings" onClick={close}>My bookings</NavLink>
      </div>
      <div className="nav-actions">
        <NavLink to="/owner" onClick={close}>{user?.role === 'owner' ? 'Owner dashboard' : 'List your car'}</NavLink>
        {user ? <button className="button outline" onClick={() => { dispatch(logout()); close(); }}>Sign out</button>
          : <button className="button outline" onClick={() => { close(); openLogin(); }}><FiUser /> Sign in</button>}
      </div>
    </nav>
  </div></header>;
}
