import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { NavBar } from './components/NavBar';
import Login from './components/Login';
import Footer from './components/Footer';
import { Empty } from './components/UI';
import { Home } from './pages/Home';
import CarDetails from './pages/CarDetails';
import MyBookings from './pages/MyBookings';
import Cars from './pages/Cars';
import Layout from './pages/owner/Layout';
import { Dashboard } from './pages/owner/Dashboard';
import { AddCar } from './pages/owner/AddCar';
import ManageCars from './pages/owner/ManageCars';
import ManageBookings from './pages/owner/ManageBookings';
import { clearAuthError, restoreSession } from './redux/Slices/AuthSlice';

export default function App() {
  const [showLogin, setShowLogin] = useState(false);
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  useEffect(() => { dispatch(restoreSession()); }, [dispatch]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  function openLogin() {
    dispatch(clearAuthError());
    setShowLogin(true);
  }

  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <NavBar key={pathname} openLogin={openLogin} />
    <main id="main-content">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/car-details/:id" element={<CarDetails openLogin={openLogin} />} />
        <Route path="/cars" element={<Cars />} />
        <Route path="/my-bookings" element={<MyBookings openLogin={openLogin} />} />
        <Route path="/owner" element={<Layout openLogin={openLogin} />}>
          <Route index element={<Dashboard />} />
          <Route path="add-car" element={<AddCar />} />
          <Route path="manage-cars" element={<ManageCars />} />
          <Route path="manage-bookings" element={<ManageBookings />} />
        </Route>
        <Route path="*" element={<div className="shell page-space"><Empty title="Page not found" action={<Link className="button primary" to="/">Go home</Link>} /></div>} />
      </Routes>
    </main>
    <Footer />
    {showLogin && <Login close={() => setShowLogin(false)} />}
  </>;
}
