# Kalvium EventHub API — event-api-muhammadsahil

Simple Node/Express backend that manages event creation and listing.

## Files
- `server.js` - main server implementing endpoints.
- `package.json`
- `data/events.json` - persistent JSON file storing events.

## Requirements / Features
- POST `/api/events` — create events (title, description, date, location, maxAttendees).
  - `eventId` auto-generated as `EVT-<Date.now()>`.
  - `currentAttendees` defaults to 0.
  - `status` defaults to `"upcoming"`.
  - Validates required fields (title, date, location, maxAttendees).
  - `maxAttendees` must be a positive integer.
  - Saves to `data/events.json` and returns the created event (201).

- GET `/api/events` — returns the JSON array of all events.

- CORS enabled for frontend integration.

## Run locally

1. Install dependencies:
   ```bash
   npm install
