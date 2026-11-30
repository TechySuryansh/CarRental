import { createElement, useEffect, useRef, useState } from 'react';
import { FiAlertCircle, FiCalendar, FiTruck, FiX } from 'react-icons/fi';

export function Notice({ children, tone = 'error' }) {
  return children && <div className={`notice ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    {tone === 'error' && <FiAlertCircle aria-hidden="true" />}{children}
  </div>;
}

export function Empty({ title, children, action, icon: Icon = FiTruck }) {
  return <div className="empty-state"><div className="empty-icon">{createElement(Icon, { 'aria-hidden': true })}</div>
    <h2>{title}</h2>{children && <p>{children}</p>}{action}
  </div>;
}

export function Loading({ children = 'Loading…' }) {
  return <div className="loading" role="status"><span className="spinner" />{children}</div>;
}

export function Status({ status }) {
  return <span className={`status status-${status}`}>{status}</span>;
}

export function DateField({ label, name, value, min, onChange, ...props }) {
  return <label className="field"><span>{label}</span><span className="field-control date-control">
    <FiCalendar aria-hidden="true" />
    <input aria-label={label} type="date" name={name} value={value} min={min} onChange={onChange} required {...props} />
  </span></label>;
}

export function Dialog({ title, onClose, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  return <dialog ref={dialog} className="dialog" aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className="dialog-inner">
      <button className="icon-button dialog-close" aria-label="Close dialog" onClick={onClose}><FiX /></button>
      <h2 id="dialog-title">{title}</h2>
      {children}
    </div>
  </dialog>;
}

export function CarImage({ car, ...props }) {
  const [failedSource, setFailedSource] = useState(null);
  if (!car?.image || failedSource === car.image) {
    return <div className="car-image-fallback" aria-label="Vehicle photo unavailable"><FiTruck aria-hidden="true" /></div>;
  }
  return <img src={car.image} alt={`${car.brand} ${car.model}`} onError={() => setFailedSource(car.image)} {...props} />;
}
