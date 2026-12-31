# DoEuropeToday

DoEuropeToday is a UK-focused European trip planner. Live flight search is awaiting approved provider access. Booking.com accommodation search remains available with its own partner access.

## Run locally

Install Node.js 20 or later. On macOS open **Start DoEuropeToday.command**, or run `npm start` from this folder. Open http://localhost:3000.

## Host on Render

Use `npm start` as the start command and set `HOST=0.0.0.0`. Render supplies the port.

## Flight search

The planner currently displays illustrative sample trips, including estimated transfer times. Flights, prices and airlines are not live and cannot be booked from the sample results. KAYAK integration is planned subject to approval and access to its documentation. See [flight-provider-plan.md](flight-provider-plan.md).

The free 14-day limit is enforced in the interface. Premium subscriptions and payments are not implemented. Live ground transport is not connected.

## Hotels

For Booking.com Demand API search, configure `BOOKING_API_TOKEN` and `BOOKING_AFFILIATE_ID` using approved partner access. Set `BOOKING_SANDBOX=1` for sandbox testing. Without access, the hotel planner offers ordinary Booking.com search links.

## Tests

Run `npm test` from this folder. Tests use fixtures. Live partner results require a configured account.
