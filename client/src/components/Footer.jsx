import { Link } from 'react-router-dom';
import { Brand } from './NavBar';

export default function Footer() {
  return <footer className="site-footer"><div className="shell footer-content">
    <div><Brand /><p>Car rentals for wherever you’re headed.</p></div>
    <nav aria-label="Footer navigation"><Link to="/cars">Explore fleet</Link><Link to="/my-bookings">My bookings</Link><Link to="/owner">List your car</Link></nav>
    <small>© {new Date().getFullYear()} Apex Drive</small>
  </div></footer>;
}
