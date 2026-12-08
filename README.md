# Interaction Lab

A responsive HCI classroom companion with a five-second comprehension test, a campus-portal A/B experiment, and a projector reveal. The site uses IBM Plex Sans headings, Poppins body text, and original Japanese-modernist geometric compositions.

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm ci
npm start
```

Open `http://localhost:4173`. Set `PORT` if that port is in use. The example reveal at `/#demo` is labeled simulated data. To test a particular campus portal, open `/#lab03`, select **Try Portal A** or **Try Portal B**, then select **Open campus portal**. Practice runs opened without a classroom code do not enter a room’s results.

## Production deployment

The live site is [telu-experiment.raifit.web.id](https://telu-experiment.raifit.web.id/) on Netlify. The `/api/*` Netlify Function uses a private, authenticated storage gateway backed by the `telu-experiment` Cloudflare D1 database. The Netlify project sets `CLASSROOM_STORAGE_URL` and the production-only `CLASSROOM_GATEWAY_SECRET`. The Worker binds the database as `CLASSROOM` and uses the matching `CLASSROOM_KEY` secret. Its allowed operations use `lib/classroom-queries.mjs`, and the database schema is in `cloudflare/schema.sql`.

To publish from a local checkout with the Netlify CLI, link the `telu-experiment` project and run `netlify deploy --prod --context production`. Netlify builds the static assets and functions. The D1 database persists across frontend redeploys. Rooms created by the local SQLite server are scoped to local development.

## Run the classroom

1. Open **Present** and create a classroom. Keep this browser profile for the session. It stores the room’s presenter credential locally.
2. Share the classroom code, room QR code, or either activity’s QR code from the presenter view. A code opens a classroom lobby. A direct activity link opens that lab. Students can also paste the room or activity link into the join form. For phones, open **Present** on a server URL the phones can reach. QR codes built from `localhost` work only on the host machine. For a shared class, run this Node application on an HTTPS host with a persistent disk and set `LAB_DATA_DIR` to the disk’s writable directory.
3. Lab 02 displays the supplied Sweet Tape screenshot for five seconds and collects three short anonymous answers. The presenter can still view earlier responses to the old stimulus.
4. For Lab 03, a pair uses one device. The observer records a private prediction. The participant then starts the portal and has up to 90 seconds to find the sample certificate.
5. Reveal predictions, actual first clicks, and the anonymous comic replay. The worksheet is printable and can be saved as PDF through the browser.

The Field Toolkit at `/#toolkit` contains experiment replays, a usability audit checklist, a worksheet, original research DOI links, and a portfolio design challenge. Checklist progress and worksheet drafts are saved in the current browser on the current site. Students can use the toolkit without a room code.

## Interpreting results

Room assignments alternate between A and B. The two variants differ only in the navigation label for the same destination. The portal records elapsed time from when the interface opens to the first destination and the sample download action. The presenter uses submitted attempts as the denominator for first-click accuracy and completion. It shows median first-click time for attempts with a click and median completion time for successful attempts. Students submit their observation after the attempt, including a timeout.

SQLite holds the room data under `data/` by default. The site asks for no names or accounts. Keep comments anonymous. The presenter credential is required to read room results. Use a fresh browser profile for a separate concurrent classroom.

Run `npm test` to verify the classroom API.

The optional entrance assembles the supplied image of [Ikkō Tanaka’s *Nihon Buyo* (1981)](https://www.moma.org/collection/works/7848/) from 13 moving pieces, ending with the mouth before the poster lifts. It plays on the first homepage visit in a browser tab. Replay it from the footer or press Escape to dismiss it. Direct student links open their activities immediately, and visitors with reduced motion enabled skip the automatic intro.
