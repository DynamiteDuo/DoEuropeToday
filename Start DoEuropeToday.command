#!/bin/zsh
cd -- "${0:A:h}"
if ! command -v node >/dev/null 2>&1; then
  echo "Please install Node.js 20 or later, then open this file again."
  read "?Press Return to close. "
  exit 1
fi
if [[ -z "$BOOKING_API_TOKEN" ]]; then
  read -s "BOOKING_API_TOKEN?Booking.com API token (Return to skip): "
  echo
  export BOOKING_API_TOKEN
fi
if [[ -n "$BOOKING_API_TOKEN" && -z "$BOOKING_AFFILIATE_ID" ]]; then
  read "BOOKING_AFFILIATE_ID?Booking.com affiliate ID: "
  export BOOKING_AFFILIATE_ID
fi
echo "Open http://localhost:${PORT:-3000} in your browser."
echo "Press Control-C to stop DoEuropeToday."
node server.cjs
