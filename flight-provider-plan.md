# Live flight matching for DoEuropeToday

## Direction

Apply to the KAYAK Affiliate Network for Flights API access. KAYAK advertises real-time flight fares, multi-city search and booking options, and describes a sandbox followed by production approval. Access and approval are not guaranteed.

- https://affiliates.kayak.com/apis/flights
- https://affiliates.kayak.com/apis

Ask the partner team to confirm UK point-of-sale coverage, regional airports, deep links for the selected offer, permitted filtering by usable city time, flexible-date searches, rate limits, pricing, attribution and whether a paid subscription for planning features is permitted. Request sandbox access and the current technical documentation. Do not assume approval or that all routes are covered.

## Local matching module

`flight-matching.cjs` accepts normalised live offers from a future approved provider adapter. It checks the selected UK departure and return airports, ordered destination airports, dates, trip length, GBP total, time-zone-aware usable city time and offer expiry when supplied. It returns only matches, sorted by total price. The catalogue currently contains seven destinations and one assumed airport per city.

Each offer has `live: true`, `total` (number, GBP for the whole party), `currency: 'GBP'`, optional `expiresAt`, and `slices`. Each slice has a `segments` array. A segment has `origin` and `destination` IATA airport codes and `departAt` and `arriveAt` ISO timestamps including a UTC offset. A slice must connect the exact selected airports without a surface transfer.

Criteria include `type` (day, weekend or multi), `origin`, `end`, ordered `stops` (catalogue city IDs), `date`, `returnDate`, `minCityMinutes` for day trips, and optional `minNights` and `maxNights`. Airport-to-city transfer times currently come from catalogue estimates, with 35 minutes after landing and 120 minutes before departure by default. An explicit `transfers` map can override each city's estimate. Weekend and multi-leg time counts 09:00–21:00 in each city's timezone.

Run `npm test` to exercise the matcher with synthetic fixtures. The matcher is not connected to the public website or a live provider. Provider-specific offer conversion, authorised searches, booking links, transfer data, full Europe coverage and user interface integration remain to be built after access is granted. Never label fixtures as live flights.

## Application description

DoEuropeToday is a UK-focused trip planner at https://doeuropetoday.co.uk. Users select a UK departure airport, destination or anywhere in Europe, dates and minimum usable time in the destination. We want to compare live flight offers, calculate time after estimated airport transfers and show qualifying itineraries with airline, times, total price and a booking link. We also plan weekend and multi-city journeys, including returning to another UK airport. We intend to charge a monthly subscription for advanced date searches. Please confirm whether this use case and filtering are permitted, what production access requires, and whether sandbox access is available.
