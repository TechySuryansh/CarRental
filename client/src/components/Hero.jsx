import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMapPin, FiSearch } from 'react-icons/fi';
import { carAPI } from '../services/api';
import { useRemote } from '../lib/useRemote';
import { today } from '../lib/presentation';
import { DateField } from './UI';

export function Hero() {
  const navigate = useNavigate();
  const { data } = useRemote(carAPI.options);
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');

  function submit(event) {
    event.preventDefault();
    const params = new URLSearchParams(new FormData(event.currentTarget));
    if (!params.get('location')) params.delete('location');
    navigate(`/cars?${params}`);
  }

  return <section className="hero-section" aria-labelledby="hero-title">
    <div className="hero">
      <div className="shell hero-content">
        <div className="eyebrow hero-eyebrow"><span /> Find your next rental</div>
        <h1 id="hero-title">The road<br />is yours<span>.</span></h1>
        <p>Pick your city, choose your dates, and find a car for wherever you’re headed.</p>
      </div>
    </div>
    <div className="shell hero-search-wrap">
      <form className="hero-search" onSubmit={submit}>
        <label className="field"><span>Pickup location</span><span className="field-control">
          <FiMapPin aria-hidden="true" />
          {data?.locations?.length ? <select name="location"><option value="">All locations</option>
            {data.locations.map(city => <option key={city}>{city}</option>)}</select>
            : <input name="location" placeholder="All locations" maxLength={100} />}
        </span></label>
        <DateField label="Pickup date" name="pickupDate" value={pickup} min={today()} onChange={event => {
          const next = event.target.value;
          setPickup(next);
          if (dropoff && dropoff < next) setDropoff('');
        }} />
        <DateField label="Return date" name="returnDate" value={dropoff} min={pickup || today()} onChange={event => setDropoff(event.target.value)} />
        <button className="button primary"><FiSearch /> Find a car</button>
      </form>
    </div>
  </section>;
}
