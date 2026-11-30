import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiPlus, FiTruck } from 'react-icons/fi';
import { CarImage, Dialog, Empty, Loading, Notice, Status } from '../../components/UI';
import { carName, money } from '../../lib/presentation';
import { useRemote } from '../../lib/useRemote';
import { errorMessage, ownerAPI } from '../../services/api';

export default function ManageCars() {
  const { state } = useLocation();
  const { data, loading, error, refresh } = useRemote(ownerAPI.getCars);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({});

  async function change(car, remove) {
    setBusy(true);
    setFeedback({});
    try {
      const response = remove ? await ownerAPI.deleteCar(car._id) : await ownerAPI.toggleCarAvailability(car._id, !car.isAvailable);
      setFeedback({ success: response.data.message });
      setSelected(null);
      refresh();
    } catch (failure) { setFeedback({ error: errorMessage(failure) }); }
    finally { setBusy(false); }
  }

  return <>
    <header className="page-heading section-heading compact"><div><h1>Your fleet.</h1><p>Manage the vehicles customers can see and book.</p></div>
      <Link className="button primary" to="/owner/add-car"><FiPlus /> Add a car</Link>
    </header>
    <Notice>{error || (!selected && feedback.error)}</Notice>
    <Notice tone="success">{feedback.success || state?.notice}</Notice>
    {loading ? <Loading>Loading your fleet…</Loading> : error ? <button className="button secondary" onClick={refresh}>Try again</button> :
      data?.cars?.length ? <section className="panel owner-section"><div className="table-scroll"><table>
        <thead><tr><th scope="col">Vehicle</th><th scope="col">Daily rate</th><th scope="col">Listing</th><th scope="col">Actions</th></tr></thead>
        <tbody>{data.cars.map(car => <tr key={car._id}>
          <th scope="row"><div className="table-car"><div><CarImage car={car} loading="lazy" /></div><span>{carName(car)}<small>{car.location}</small></span></div></th>
          <td>{money(car.pricePerDay)}</td><td><Status status={car.isAvailable ? 'live' : 'hidden'} /></td>
          <td><div className="button-row"><button className="button secondary" disabled={busy} onClick={() => change(car, false)}>{car.isAvailable ? 'Hide listing' : 'Show listing'}</button>
            <button className="text-button danger-text" disabled={busy} onClick={() => { setSelected(car); setFeedback({}); }}>Remove</button></div></td>
        </tr>)}</tbody>
      </table></div></section> :
      <Empty icon={FiTruck} title="Your fleet is empty" action={<Link className="button primary" to="/owner/add-car">Add your first car</Link>}>Publish a listing to start receiving reservations.</Empty>}
    {selected && <Dialog title="Remove this listing?" onClose={() => { if (!busy) setSelected(null); }}>
      <p className="muted">{carName(selected)} will no longer appear in the fleet. Existing reservations stay in your records.</p>
      <Notice>{feedback.error}</Notice>
      <div className="button-row form"><button className="button secondary" onClick={() => setSelected(null)} disabled={busy}>Keep listing</button>
        <button className="button danger" onClick={() => change(selected, true)} disabled={busy}>{busy ? 'Removing…' : 'Remove listing'}</button></div>
    </Dialog>}
  </>;
}
