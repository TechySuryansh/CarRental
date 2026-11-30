import { useState } from 'react';
import { FiCalendar } from 'react-icons/fi';
import { Empty, Loading, Notice, Status } from '../../components/UI';
import { bookingTotal, carName, dateLabel, isActive, money } from '../../lib/presentation';
import { useRemote } from '../../lib/useRemote';
import { bookingAPI, errorMessage } from '../../services/api';

export default function ManageBookings() {
  const { data, loading, error, refresh } = useRemote(bookingAPI.getOwnerBookings);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState({});
  const bookings = (data?.bookings ?? []).filter(booking => filter === 'all' || booking.status === filter);

  async function change(id, status) {
    setBusy(id);
    setFeedback({});
    try {
      const { data } = await bookingAPI.changeBookingStatus(id, status);
      setFeedback({ success: data.message });
      refresh();
    } catch (failure) { setFeedback({ error: errorMessage(failure) }); }
    finally { setBusy(null); }
  }

  return <>
    <header className="page-heading section-heading compact"><div><h1>Reservations.</h1><p>Review rental requests and update their status.</p></div>
      <label className="field">Filter by status<select value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="all">All statuses</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
      </select></label>
    </header>
    <Notice>{error || feedback.error}</Notice><Notice tone="success">{feedback.success}</Notice>
    {loading ? <Loading>Loading reservations…</Loading> : error ? <button className="button secondary" onClick={refresh}>Try again</button> : bookings.length ?
      <section className="panel owner-section"><div className="table-scroll"><table>
        <thead><tr><th scope="col">Vehicle and customer</th><th scope="col">Rental dates</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
        <tbody>{bookings.map(booking => <tr key={booking._id}>
          <th scope="row">{carName(booking.car)}<small>{booking.user?.name || 'Customer unavailable'}</small></th>
          <td>{dateLabel(booking.pickupDate)}<small>to {dateLabel(booking.returnDate)}</small></td>
          <td>{money(bookingTotal(booking))}</td><td><Status status={booking.status} /></td>
          <td>{isActive(booking) ? <div className="button-row">
            <button className="button secondary" disabled={Boolean(busy)} onClick={() => change(booking._id, booking.status === 'pending' ? 'confirmed' : 'completed')}>{busy === booking._id ? 'Saving…' : booking.status === 'pending' ? 'Confirm' : 'Complete'}</button>
            <button className="text-button danger-text" disabled={Boolean(busy)} onClick={() => change(booking._id, 'cancelled')}>Cancel</button>
          </div> : '—'}</td>
        </tr>)}</tbody>
      </table></div></section> : <Empty icon={FiCalendar} title="No matching reservations">New requests and their latest status will appear here.</Empty>}
  </>;
}
