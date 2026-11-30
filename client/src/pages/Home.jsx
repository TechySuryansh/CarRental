import { Link } from 'react-router-dom';
import { FiCalendar, FiKey, FiMapPin } from 'react-icons/fi';
import { fleetPreview } from '../lib/fleetPreview';
import { Hero } from '../components/Hero';
import CarCard from '../components/CarCard';
import { carAPI } from '../services/api';
import { useRemote } from '../lib/useRemote';

const loadFeatured = () => carAPI.getAllCars({ limit: 3 });

export function Home() {
  const { data } = useRemote(loadFeatured);
  const hasCars = Boolean(data?.cars?.length);
  const featured = hasCars ? data.cars : fleetPreview;

  return <>
    <Hero />
    <section className="shell featured-section" aria-labelledby="featured-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow"><span /> The fleet</p>
          <h2 id="featured-title">Find your kind of drive.</h2>
          {!hasCars && <p className="muted">Sample vehicles and rates. Search your dates for live availability.</p>}
        </div>
        <Link to="/cars" className="button secondary">View all cars</Link>
      </div>
      <div className="car-grid">{featured.map(car => <CarCard key={car._id} car={car} preview={!hasCars} />)}</div>
    </section>
    <section className="how-section">
      <div className="shell how-layout">
        <div><p className="eyebrow"><span /> How it works</p><h2>Your trip starts here.</h2></div>
        <div className="how-step"><FiMapPin /><h3>Pick a location</h3><p>Choose where you want to collect your car.</p></div>
        <div className="how-step"><FiCalendar /><h3>Set your dates</h3><p>Compare cars available for your full trip.</p></div>
        <div className="how-step"><FiKey /><h3>Request your car</h3><p>Review the total and track confirmation in My bookings.</p></div>
      </div>
    </section>
  </>;
}
