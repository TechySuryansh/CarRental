const currency = import.meta.env.VITE_CURRENCY || 'USD';
const formatMoney = new Intl.NumberFormat(undefined, {
  style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const formatDay = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export const money = amount => formatMoney.format(amount ?? 0);
export const today = () => new Date().toISOString().slice(0, 10);
export const dateValue = date => date?.slice(0, 10) ?? '';
export const dateLabel = date => date ? formatDay.format(new Date(date)) : '—';
export const carName = car => car ? `${car.brand} ${car.model}` : 'Car details unavailable';
export const bookingTotal = booking => booking.totalAmount ?? booking.price;
export const isActive = booking => ['pending', 'confirmed'].includes(booking.status);
