import { createElement, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar, FiCheckCircle, FiClock, FiDollarSign, FiPlus, FiTruck } from 'react-icons/fi';
import { Empty, Loading, Notice, Status } from '../../components/UI';
import { bookingTotal, carName, dateLabel, money, today } from '../../lib/presentation';
import { useRemote } from '../../lib/useRemote';
import { ownerAPI } from '../../services/api';

export function Dashboard() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const load = useCallback(() => ownerAPI.getDashboardData(month), [month]);
  const { data, loading, error, refresh } = useRemote(load);
  const stats = data?.dashboardData;
  const metrics = stats ? [
    ['Fleet listings', stats.totalCars, FiTruck],
    ['Total bookings', stats.totalBookings, FiCalendar],
    ['Awaiting confirmation', stats.pendingBookings, FiClock],
    ['Completed bookings', stats.completedBookings, FiCheckCircle],
  ] : [];

  return <>
    <header className="page-heading section-heading compact"><div><h1>Overview.</h1><p>Your fleet and reservation activity.</p></div>
      <Link className="button primary" to="/owner/add-car"><FiPlus /> Add a car</Link>
    </header>
    <div className="report-controls"><label className="field">Revenue month<input type="month" value={month} onChange={event => { if (event.target.value) setMonth(event.target.value); }} /></label></div>
    {loading ? <Loading>Loading dashboard…</Loading> : error ? <><Notice>{error}</Notice><button className="button secondary" onClick={refresh}>Try again</button></> : stats && <>
      <div className="metrics">{metrics.map(([label, value, Icon]) => <div className="panel metric" key={label}>
        {createElement(Icon)}<span>{label}</span><strong>{value}</strong>
      </div>)}</div>
      <div className="panel revenue-panel"><span className="revenue-icon"><FiDollarSign /></span><div><p>Completed booking revenue</p><strong>{money(stats.monthlyRevenue)}</strong></div></div>
      <section className="panel owner-section">
        <div className="section-heading compact"><h2>Recent reservations</h2><Link className="text-button" to="/owner/manage-bookings">All reservations</Link></div>
        {stats.recentBookings.length ? <div className="table-scroll"><table>
          <thead><tr><th scope="col">Car</th><th scope="col">Customer</th><th scope="col">Pickup</th><th scope="col">Status</th><th scope="col">Total</th></tr></thead>
          <tbody>{stats.recentBookings.map(booking => <tr key={booking._id}>
            <th scope="row">{carName(booking.car)}</th><td>{booking.user?.name || '—'}</td><td>{dateLabel(booking.pickupDate)}</td><td><Status status={booking.status} /></td><td>{money(bookingTotal(booking))}</td>
          </tr>)}</tbody>
        </table></div> : <Empty icon={FiCalendar} title="No reservations yet">Bookings will appear here when customers request your cars.</Empty>}
      </section>
    </>}
  </>;
}
