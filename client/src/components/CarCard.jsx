import { Link } from 'react-router-dom';
import { FiMapPin, FiSettings, FiUsers } from 'react-icons/fi';
import { carName, money } from '../lib/presentation';
import { CarImage } from './UI';

export default function CarCard({ car, dates, preview = false }) {
  return <article className="car-card">
    <div className={`car-card-media ${preview ? 'preview-media' : ''}`}>
      <CarImage car={car} loading="lazy" />
      <span className="car-category">{car.category}</span>
    </div>
    <div className="car-card-body">
      <div className="car-heading">
        <div>
          <h3>{carName(car)}</h3>
          <span className="car-location"><FiMapPin aria-hidden="true" />{car.location}</span>
        </div>
        <div className="car-rate"><strong>{money(car.pricePerDay)}</strong><span>/ day</span></div>
      </div>
      <div className="car-card-bottom">
        <span><FiSettings aria-hidden="true" />{car.transmission}</span>
        <span><FiUsers aria-hidden="true" />{car.seating_capacity} seats</span>
        {!preview && <Link className="card-link" to={{ pathname: `/car-details/${car._id}`, search: dates }} aria-label={`View ${carName(car)}`}>View car</Link>}
      </div>
    </div>
  </article>;
}
