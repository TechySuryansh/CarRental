import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiUpload } from 'react-icons/fi';
import { Notice } from '../../components/UI';
import { ownerAPI, errorMessage } from '../../services/api';

const fields = [
  { name: 'brand', label: 'Brand', placeholder: 'e.g. Toyota' },
  { name: 'model', label: 'Model', placeholder: 'e.g. Camry' },
  { name: 'year', label: 'Model year', type: 'number', min: 1886, max: new Date().getFullYear() + 1 },
  { name: 'category', label: 'Category', options: ['Sedan', 'SUV', 'Coupe', 'Hatchback', 'Convertible', 'Truck', 'Van', 'Wagon', 'Sports'] },
  { name: 'pricePerDay', label: 'Daily rate', type: 'number', min: '0.01', max: '1000000', step: '0.01' },
  { name: 'seating_capacity', label: 'Seats', type: 'number', min: 1, max: 100 },
  { name: 'transmission', label: 'Transmission', options: ['Automatic', 'Manual', 'Semi-Automatic'] },
  { name: 'fuel_type', label: 'Fuel type', options: ['Petrol', 'Gasoline', 'Diesel', 'Hybrid', 'Electric'] },
  { name: 'location', label: 'Pickup city', placeholder: 'e.g. New York' },
];

export function AddCar() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState('');

  async function submit(event) {
    event.preventDefault();
    const input = new FormData(event.currentTarget);
    const image = input.get('image');
    input.delete('image');
    if (image.size > 5 * 1024 * 1024) { setError('Choose an image smaller than 5 MB.'); return; }
    const request = new FormData();
    request.set('image', image);
    request.set('carData', JSON.stringify(Object.fromEntries(input)));
    setBusy(true);
    setError('');
    try {
      await ownerAPI.addCar(request);
      navigate('/owner/manage-cars', { state: { notice: 'Your car was added to the fleet.' } });
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  return <>
    <header className="page-heading"><h1>Add a car.</h1><p>Create a listing for renters to discover and book.</p></header>
    <form className="panel owner-section stack" onSubmit={submit}>
      <h2>Listing details</h2>
      <div className="form-grid">
        {fields.map(({ label, options, ...input }) => <label className="field" key={input.name}>{label}
          {options ? <select name={input.name} required defaultValue=""><option value="">Select {label.toLowerCase()}</option>
            {options.map(option => <option key={option}>{option}</option>)}</select>
            : <input {...input} maxLength={input.type === 'number' ? undefined : 100} required />}
        </label>)}
      </div>
      <label className="field">Description<textarea name="description" rows={4} maxLength={2000} required placeholder="Describe the car and any features worth knowing about." /></label>
      <label className="upload-field"><FiUpload /><span><strong>Vehicle photo</strong><small>{photo || 'JPEG, PNG or WebP · up to 5 MB'}</small></span>
        <input name="image" type="file" required accept="image/jpeg,image/png,image/webp" onChange={event => setPhoto(event.target.files[0]?.name || '')} /></label>
      <Notice>{error}</Notice>
      <div className="button-row"><Link className="button secondary" to="/owner/manage-cars">Cancel</Link>
        <button className="button primary" disabled={busy}>{busy ? 'Publishing…' : 'Publish listing'}</button></div>
    </form>
  </>;
}
