import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FiCalendar, FiMapPin, FiUser } from 'react-icons/fi';
import { CarImage, DateField, Dialog, Empty, Loading, Notice, Status } from '../components/UI';
import { bookingTotal, carName, dateLabel, dateValue, isActive, money, today } from '../lib/presentation';
import { useRemote } from '../lib/useRemote';
import { bookingAPI, errorMessage } from '../services/api';

function BookingDialog({ booking, action, onClose, onSuccess }) {
  const editing = action === 'edit';
  const [pickup, setPickup] = useState(dateValue(booking.pickupDate));
  const [dropoff, setDropoff] = useState(dateValue(booking.returnDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = editing
        ? await bookingAPI.updateBooking({ bookingId: booking._id, pickupDate: pickup, returnDate: dropoff })
        : await bookingAPI.deleteBooking(booking._id);
      onSuccess(data.message);
    } catch (failure) {
      setError(errorMessage(failure));
      setSaving(false);
    }
  }

  return <Dialog title={editing ? 'Change trip dates' : 'Cancel this booking?'} onClose={() => { if (!saving) onClose(); }}>
    <p className="muted">{editing
      ? 'Your total will be recalculated at the current daily rate, and the owner will review your new dates.'
      : `Your booking for the ${carName(booking.car)} will be cancelled and kept in your trip history.`}</p>
    <form className="stack form" onSubmit={submit}>
      {editing && <div className="date-grid">
        <DateField label="Pickup date" value={pickup} min={today()} onChange={event => {
          setPickup(event.target.value);
          if (dropoff < event.target.value) setDropoff('');
        }} disabled={saving} />
        <DateField label="Return date" value={dropoff} min={pickup || today()} onChange={event => setDropoff(event.target.value)} disabled={saving} />
      </div>}
      <Notice>{error}</Notice>
      <div className="button-row">
        <button className="button secondary" type="button" onClick={onClose} disabled={saving}>Go back</button>
        <button className={`button ${editing ? 'primary' : 'danger'}`} disabled={saving}>{saving ? 'Saving…' : editing ? 'Request new dates' : 'Cancel booking'}</button>
      </div>
    </form>
  </Dialog>;
}

export default function MyBookings({ openLogin }) {
  const { user, initialized } = useSelector(state => state.auth);
  const { state } = useLocation();
  const { data, loading, status, error, refresh } = useRemote(user ? bookingAPI.getUserBookings : null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const bookings = data?.bookings ?? [];

  return <div className="shell page-space">
    <header className="page-heading"><p className="eyebrow"><span /> Your trips</p><h1>My bookings.</h1><p>Review reservations, change dates, and track confirmation.</p></header>
    {!initialized || loading ? <Loading>Loading your bookings…</Loading> :
      !user || status === 401 ? <Empty icon={FiUser} title="Sign in to see your bookings" action={<button className="button primary" onClick={openLogin}>Sign in</button>}>Your current and past reservations are stored here.</Empty> :
      error ? <><Notice>{error}</Notice><button className="button secondary" onClick={refresh}>Try again</button></> : <>
        <Notice tone="success">{notice || state?.notice}</Notice>
        {bookings.length ? <div className="trips-list">{bookings.map(booking => <article className="trip-card panel" key={booking._id}>
          <div className="trip-image"><CarImage car={booking.car} /></div>
          <div className="trip-content">
            <div className="trip-title"><h2>{carName(booking.car)}</h2><Status status={booking.status} /></div>
            <p className="inline-icon"><FiCalendar />{dateLabel(booking.pickupDate)} – {dateLabel(booking.returnDate)}</p>
            {booking.car?.location && <p className="inline-icon"><FiMapPin />{booking.car.location}</p>}
            {isActive(booking) && <div className="button-row trip-actions">
              <button className="button secondary" onClick={() => setSelected({ booking, action: 'edit' })}>Change dates</button>
              <button className="text-button danger-text" onClick={() => setSelected({ booking, action: 'cancel' })}>Cancel booking</button>
            </div>}
          </div>
          <div className="trip-total"><span>Trip total</span><strong>{money(bookingTotal(booking))}</strong></div>
        </article>)}</div> : <Empty icon={FiCalendar} title="No trips booked yet" action={<Link to="/cars" className="button primary">Explore fleet</Link>}>Find a car for your next trip.</Empty>}
      </>}
    {selected && <BookingDialog {...selected} onClose={() => setSelected(null)} onSuccess={message => {
      setSelected(null);
      setNotice(message);
      refresh();
    }} />}
  </div>;
}
