# Apex Drive

A car rental app with a public fleet, customer booking history, and an owner workspace for listings, reservations, and completed booking revenue.

## Run locally

Use Node.js 22 or later and a MongoDB replica set. MongoDB Atlas works, and a single-node replica set is enough for local development.

If you have Docker, start a local database and initialize the replica set once.

```sh
docker run -d --name carrental-mongo -p 127.0.0.1:27017:27017 mongo:8 --replSet rs0 --bind_ip_all
docker exec carrental-mongo mongosh --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"127.0.0.1:27017"}]})'
```

From the repository root, start the API in one terminal.

```sh
cd server
npm ci
cp -n .env.example .env
```

Set `JWT_SECRET` in `server/.env` before starting. Use `openssl rand -hex 32` to generate a local secret. Update `MONGODB_URI` if you are using another database. Configure the ImageKit variables to upload car and owner profile photos. Then run `npm run dev` from `server`.

Start the client in another terminal.

```sh
cd client
npm ci
cp -n .env.example .env
npm run dev
```

The default client is at [localhost:5173](http://localhost:5173) and the API is at [localhost:3000](http://localhost:3000). Set `VITE_CURRENCY` to the ISO currency for your listing prices.

Create an owner account to add cars, or set `SEED_OWNER_EMAIL` to an existing owner and run `npm run seed` from `server` to add sample inventory. Seeding preserves existing listings.

The repository's hosted endpoints are [the Vercel frontend](https://car-rental-flame-xi.vercel.app/) and [the Render API](https://carrental-sjyq.onrender.com). Deploy the API before the client when releasing changes to both.

## Checks

Run `npm run lint` and `npm run build` from `client`. Run `npm test` from `server` for date and pricing unit tests. To include the API integration suite, set `MONGO_TEST_URI` to a test replica set. The suite creates and drops its own temporary database. GitHub Actions runs the build, lint, unit tests, and integration tests.

## Booking rules

Pickup and return are inclusive calendar days. A same-day booking costs one day. Pending and confirmed reservations occupy the selected dates, and completed bookings retain their historical date range. Cancelling a booking releases its dates and keeps the record. A change to the dates recalculates the total and returns the booking to pending for owner confirmation.

The API serializes reservation writes per car in a MongoDB transaction. The quote is checked again when the customer submits the reservation. Owner tools require an owner account, and the API scopes reservations and listings to the signed-in owner.

Revenue reports use UTC calendar months and the booking's completion date. For bookings completed before completion timestamps were recorded, the report uses their last update time as an estimate.

## Main API routes

| Method and route | Purpose |
| --- | --- |
| `POST /api/user/register`, `POST /api/user/login` | Create an account or sign in |
| `GET /api/user/data` | Restore the signed-in profile |
| `GET /api/owner/all-cars` | Search, filter, sort, and paginate the public fleet |
| `GET /api/owner/catalog-options`, `GET /api/owner/cars/:id` | Read filter choices or one car |
| `POST /api/booking/check-availability`, `POST /api/booking/quote` | Search by dates or price a rental |
| `POST /api/booking/create-booking`, `GET /api/booking/user-bookings` | Request and view customer bookings |
| `POST /api/booking/update-booking`, `POST /api/booking/delete-booking` | Reschedule or cancel a booking |
| `GET /api/booking/owner-bookings`, `POST /api/booking/change-booking-status` | Review and update owner reservations |
| `GET /api/owner/cars`, `POST /api/owner/add-car`, `POST /api/owner/toggle-car`, `POST /api/owner/delete-car` | Manage owner listings |
| `POST /api/owner/change-role`, `POST /api/owner/update-image`, `GET /api/owner/dashboard-data` | Enable owner tools, update a photo, or view reports |
