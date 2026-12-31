# DoEuropeToday

DoEuropeToday uses Travelpayouts White Label for flight searches. Booking.com accommodation search remains available with its own partner access.

## Run locally

Install Node.js 20 or later. On macOS open **Start DoEuropeToday.command**, or run `npm start` from this folder. Open http://localhost:3000.

For local testing, open **Find trips** and save your public HTTPS White Label address in the dialog. The address must be supplied by Travelpayouts. No flight API key is needed for these links.

## Configure the hosted site

Set `TRAVELPAYOUTS_WHITE_LABEL_URL` in the hosting environment to your public White Label address. This makes prefilled links available to all visitors. Use `HOST=0.0.0.0` on Render, with `npm start` as the start command.

To embed the search widget, follow the [Travelpayouts widget setup guide](https://support.travelpayouts.com/hc/en-us/articles/26857907357458-Setting-up-a-White-Label-with-Widget-type). Install the generated code in the three files described in [travelpayouts/README.md](travelpayouts/README.md), then redeploy. Only install code from your own trusted account.

## Search limitations

Travelpayouts controls flight availability, prices and displayed results. DoEuropeToday cannot automatically filter the partner results by time in the city or airport transfers. Travellers must verify these details before booking. Flexible and anywhere choices are narrowed to a selected route and dates in the search dialog. Multi-leg and different-return-airport trips create separate one-way searches. The provider's documented link format omits the year, so travellers should verify dates.

The sample preview uses illustrative flights and prices. The 14-day date limit is enforced. Premium subscriptions and payments are not implemented. Live ground transport and hotel routing are not yet connected.

## Hotels

For Booking.com Demand API search, configure `BOOKING_API_TOKEN` and `BOOKING_AFFILIATE_ID` using approved partner access. Set `BOOKING_SANDBOX=1` for sandbox testing. Without access, the hotel planner offers ordinary Booking.com search links.

## Tests

Run `npm test` from this folder. Tests use fixtures. Live partner results require a configured account.
