import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSearch } from 'react-icons/fi';
import CarCard from '../components/CarCard';
import { DateField, Empty, Loading, Notice } from '../components/UI';
import { bookingAPI, carAPI } from '../services/api';
import { today } from '../lib/presentation';
import { useRemote } from '../lib/useRemote';

export default function Cars() {
  const [params, setParams] = useSearchParams();
  const key = params.toString();
  const pickup = params.get('pickupDate') || '';
  const dropoff = params.get('returnDate') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const load = useCallback(() => {
    const filters = Object.fromEntries(new URLSearchParams(key));
    return filters.pickupDate || filters.returnDate
      ? bookingAPI.checkAvailability(filters) : carAPI.getAllCars(filters);
  }, [key]);
  const { data, error, loading, refresh } = useRemote(load);
  const { data: options } = useRemote(carAPI.options);
  const filterKey = key.replace(/(^|&)page=[^&]*/g, '').replace(/^&/, '');
  const dates = pickup && dropoff ? `?${new URLSearchParams({ pickupDate: pickup, returnDate: dropoff })}` : '';

  function submit(event) {
    event.preventDefault();
    const values = [...new FormData(event.currentTarget)].filter(([, value]) => value.trim());
    setParams(values);
  }

  function goToPage(number) {
    const next = new URLSearchParams(params);
    next.set('page', number);
    setParams(next);
    document.getElementById('fleet-results').scrollIntoView({ block: 'start' });
  }

  return <div className="shell page-space">
    <header className="page-heading">
      <p className="eyebrow"><span /> The fleet</p>
      <h1>Explore the fleet.</h1>
      <p>Find the right car for your trip.</p>
    </header>
    <div className="catalog-layout">
      <aside className="panel filters">
        <div className="section-heading compact"><h2>Filters</h2><button className="text-button" onClick={() => setParams({})}>Reset</button></div>
        <form key={filterKey} className="stack" onSubmit={submit}>
          <label className="field">Search cars<input name="q" placeholder="Brand or model" defaultValue={params.get('q') || ''} maxLength={100} /></label>
          <label className="field">Pickup location
            <input name="location" list="fleet-locations" placeholder="All locations" defaultValue={params.get('location') || ''} maxLength={100} />
            <datalist id="fleet-locations">{options?.locations?.map(city => <option key={city} value={city} />)}</datalist>
          </label>
          <DateField label="Pickup date" name="pickupDate" defaultValue={pickup} min={today()} required={false} />
          <DateField label="Return date" name="returnDate" defaultValue={dropoff} min={today()} required={false} />
          <label className="field">Category
            <select name="category" defaultValue={params.get('category') || ''}>
              <option value="">All categories</option>
              {params.get('category') && !options?.categories?.includes(params.get('category')) && <option>{params.get('category')}</option>}
              {options?.categories?.map(category => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="field">Maximum daily rate<input name="maxPrice" inputMode="decimal" type="number" min="0" step="0.01" placeholder="Any amount" defaultValue={params.get('maxPrice') || ''} /></label>
          <input type="hidden" name="sort" value={params.get('sort') || ''} />
          <button className="button primary"><FiSearch /> Apply filters</button>
        </form>
      </aside>
      <section id="fleet-results" className="fleet-results" aria-label="Car results" aria-busy={loading}>
        <div className="results-bar">
          <p role="status">{loading ? 'Finding cars…' : data ? `${data.total} ${data.total === 1 ? 'car' : 'cars'} found` : 'Search results'}</p>
          <label>Sort by <select aria-label="Sort by" value={params.get('sort') || 'newest'} onChange={event => {
            const next = new URLSearchParams(params);
            next.set('sort', event.target.value);
            next.delete('page');
            setParams(next);
          }}>
            <option value="newest">Newest</option><option value="priceLow">Price: low to high</option>
            <option value="priceHigh">Price: high to low</option><option value="name">Name: A–Z</option>
          </select></label>
        </div>
        {loading ? <Loading /> : error ? <><Notice>{error}</Notice><button className="button secondary" onClick={refresh}>Try again</button></>
          : !data?.cars?.length ? <Empty title="No cars found" action={<button onClick={() => setParams({})} className="button secondary">Clear filters</button>}>Try a different location, date range, or filter.</Empty>
          : <div className="car-grid catalog-grid">{data.cars.map(car => <CarCard key={car._id} car={car} dates={dates} />)}</div>}
        {data?.pages > 1 && <nav aria-label="Pagination" className="pagination">
          <button className="button secondary" disabled={page <= 1} onClick={() => goToPage(page - 1)}>Previous</button>
          <span>Page {page} of {data.pages}</span>
          <button className="button secondary" disabled={page >= data.pages} onClick={() => goToPage(page + 1)}>Next</button>
        </nav>}
      </section>
    </div>
  </div>;
}
