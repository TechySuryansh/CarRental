import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FiDroplet, FiMapPin, FiSettings, FiUsers } from 'react-icons/fi';
import { bookingAPI, carAPI, errorMessage } from '../services/api';
import { CarImage, DateField, Empty, Loading, Notice } from '../components/UI';
import { carName, money, today } from '../lib/presentation';
import { useRemote } from '../lib/useRemote';

function BookingPanel({ car, initialPickup, initialReturn, openLogin }) {
  const user = useSelector(state => state.auth.user);
  const navigate = useNavigate();
  const [pickup, setPickup] = useState(initialPickup);
  const [dropoff, setDropoff] = useState(initialReturn);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const loadQuote = useCallback(() => bookingAPI.quote({
    carId: car._id, pickupDate: pickup, returnDate: dropoff,
  }), [car._id, pickup, dropoff]);
  const ready = pickup >= today() && dropoff >= pickup;
  const { data, error, loading, refresh } = useRemote(ready ? loadQuote : null);
  const quote = data?.quote;

  const update = setter => event => {
    setter(event.target.value);
    setMessage('');
  };
  async function submit(event) {
    event.preventDefault();
    if (!user) { openLogin(); return; }
    if (!quote || loading) return;
    setSaving(true);
    setMessage('');
    try {
      await bookingAPI.createBooking({ carId: car._id, pickupDate: pickup, returnDate: dropoff, expectedTotal: quote.total });
      navigate('/my-bookings', { state: { notice: 'Booking requested. You can track confirmation here.' } });
    } catch (failure) {
      setMessage(errorMessage(failure));
      if (failure.response?.status === 409) refresh();
    } finally {
      setSaving(false);
    }
  }

  return <aside className="panel booking-panel" aria-label="Request a booking">
    <p className="booking-rate"><strong>{money(car.pricePerDay)}</strong> <span>/ day</span></p>
    <form className="stack" onSubmit={submit}>
      <div className="date-grid">
        <DateField label="Pickup date" value={pickup} min={today()} onChange={event => {
          update(setPickup)(event);
          if (dropoff && dropoff < event.target.value) setDropoff('');
        }} disabled={saving} />
        <DateField label="Return date" value={dropoff} min={pickup || today()} onChange={update(setDropoff)} disabled={saving} />
      </div>
      {loading ? <Loading>Checking availability…</Loading> : error ? <Notice>{error}</Notice> : quote &&
        <div className="quote" aria-live="polite"><span>{money(quote.pricePerDay)} × {quote.days} {quote.days === 1 ? 'day' : 'days'}</span>
          <div><strong>Trip total</strong><strong>{money(quote.total)}</strong></div>
        </div>}
      <Notice>{message}</Notice>
      <button className="button primary" disabled={saving || loading || Boolean(error) || !quote}>{saving ? 'Requesting…' : user ? 'Request booking' : 'Sign in to book'}</button>
      <p className="booking-note">The owner confirms your booking after reviewing the request.</p>
    </form>
  </aside>;
}

export default function CarDetails({ openLogin }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const load = useCallback(() => carAPI.getCarById(id), [id]);
  const { data, loading, error, status, refresh } = useRemote(load);
  const car = data?.car;

  return <div className="shell page-space">
    <Link to={{ pathname: '/cars', search: params.toString() }} className="back-link">Back to the fleet</Link>
    {loading ? <Loading>Loading car details…</Loading> : !car ?
      <Empty title={status === 404 ? 'Car unavailable' : 'Could not load this car'}
        action={status === 404 ? <Link to="/cars" className="button secondary">Explore fleet</Link> : <button className="button secondary" onClick={refresh}>Try again</button>}>{error}</Empty>
      : <>
        <header className="page-heading">
          <p className="eyebrow"><span /> {car.category}</p>
          <h1>{carName(car)}.</h1>
          <p className="inline-icon"><FiMapPin />{car.location} · {car.year}</p>
        </header>
        <div className="details-layout">
          <section>
            <div className="detail-image"><CarImage car={car} /></div>
            <div className="detail-specs">
              <div><FiUsers /> <span><small>Seats</small>{car.seating_capacity}</span></div>
              <div><FiSettings /> <span><small>Transmission</small>{car.transmission}</span></div>
              <div><FiDroplet /> <span><small>Fuel type</small>{car.fuel_type}</span></div>
            </div>
            <div className="car-about"><h2>About this car</h2><p>{car.description}</p></div>
          </section>
          <BookingPanel key={`${id}|${params}`} car={car} initialPickup={params.get('pickupDate') || ''} initialReturn={params.get('returnDate') || ''} openLogin={openLogin} />
        </div>
      </>}
  </div>;
}
