import { createElement, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink, Outlet } from 'react-router-dom';
import { FiCalendar, FiGrid, FiPlus, FiTruck, FiUser } from 'react-icons/fi';
import { Empty, Loading, Notice } from '../../components/UI';
import { errorMessage, ownerAPI } from '../../services/api';
import { profileUpdated } from '../../redux/Slices/AuthSlice';

const links = [
  ['/owner', 'Overview', FiGrid],
  ['/owner/manage-cars', 'Fleet', FiTruck],
  ['/owner/manage-bookings', 'Reservations', FiCalendar],
  ['/owner/add-car', 'Add a car', FiPlus],
];

export default function Layout({ openLogin }) {
  const { user, initialized } = useSelector(state => state.auth);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({});
  const dispatch = useDispatch();

  async function becomeOwner() {
    setSaving(true);
    setFeedback({});
    try {
      await ownerAPI.changeRole();
      dispatch(profileUpdated({ role: 'owner' }));
    } catch (failure) {
      setFeedback({ error: errorMessage(failure) });
    } finally {
      setSaving(false);
    }
  }

  async function changePhoto(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setSaving(true);
    setFeedback({});
    const form = new FormData();
    form.set('image', file);
    try {
      const { data } = await ownerAPI.updateImage(form);
      dispatch(profileUpdated({ image: data.image }));
      setFeedback({ success: data.message });
    } catch (failure) { setFeedback({ error: errorMessage(failure) }); }
    finally { setSaving(false); }
  }

  if (!initialized) return <div className="shell page-space"><Loading /></div>;
  if (user?.role !== 'owner') {
    return <div className="shell page-space">
      <header className="page-heading"><p className="eyebrow"><span /> Owner workspace</p><h1>List your car.</h1><p>Manage your listings, availability, and rental requests in one place.</p></header>
      <Notice>{feedback.error}</Notice>
      <Empty icon={user ? FiTruck : FiUser} title={user ? 'Set up your owner workspace' : 'Sign in to get started'}
        action={<button className="button primary" disabled={saving} onClick={user ? becomeOwner : openLogin}>{saving ? 'Setting up…' : user ? 'Become an owner' : 'Sign in'}</button>}>
        {user ? 'Enable owner tools for your existing account.' : 'Sign in or create an account to start listing cars.'}
      </Empty>
    </div>;
  }

  return <div className="shell page-space owner-layout">
    <aside className="panel owner-sidebar">
      <p className="eyebrow"><span /> Owner workspace</p>
      <div className="owner-profile">
        {user.image ? <img src={user.image} alt="" /> : <span className="avatar">{user.name?.[0]?.toUpperCase()}</span>}
        <div><strong>{user.name}</strong><label className="text-button photo-upload">
          {saving ? 'Uploading…' : 'Change photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={changePhoto} disabled={saving} />
        </label></div>
      </div>
      <nav aria-label="Owner navigation">{links.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/owner'}>{createElement(Icon)}{label}</NavLink>)}</nav>
    </aside>
    <div className="owner-content"><Notice>{feedback.error}</Notice><Notice tone="success">{feedback.success}</Notice><Outlet /></div>
  </div>;
}
