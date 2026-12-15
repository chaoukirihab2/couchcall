# Couchcall

Cozy meeting platform: accounts, scheduled and instant meetings, 3D living-room view with walking avatars,
WebRTC video and audio, background removal, eye contact, chat, reactions, screen sharing, and a data and charts
module (bar, line, pie, donut, scatter, heatmap, geographic map, statistics, real-time, compare; CSV, Excel, JSON).

## 1. Run and test locally
    npm install
    npm test          # starts the server and checks sign up, login, meetings, missed meetings, live rooms
    npm start         # then open http://localhost:3000
Open the invite link in a second browser (or a private window) with a second account to test with two people.

## 2. Deploy (so your professor gets a link)
Render.com: New > Blueprint (uses render.yaml) or New > Web Service (build `npm install`, start `npm start`).
Always share the https address: browsers only allow the camera and microphone on https or localhost.

Environment variables:
- `SECRET` long random string (Render can generate it)
- `BASE_URL` your public address, e.g. https://couchcall.onrender.com (used in emailed links)
- `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` relay server so calls work across different networks and on mobile data.
  A free plan from a TURN provider (for example Metered or Cloudflare) gives you these three values.
- `SMTP_URL` e.g. smtps://user:password@smtp.example.com to send invitations and password-reset emails.
  Without it, invitations open your own email app and password reset is switched off.
- `DB_FILE` path of the data file. Free hosts erase it on restart: use a persistent disk or a hosted database.

## 3. Links
- Meeting link: `/room.html?code=XXXXXX` (short form `/r/XXXXXX`). Anyone opening it is asked to sign in first, then lands in the room.
- Health check: `/healthz`

## 4. If the camera does not work
- Use the https address (or localhost). The lobby tells you when this is the problem.
- Click the camera icon in the address bar, allow camera and microphone, then reload.
- Close other apps using the camera (Zoom, Teams, another tab).
- Video between people on different networks needs the TURN variables above.

## Pages
`/` landing, `/auth.html` sign in and sign up, `/forgot.html`, `/app.html` dashboard, `/new.html`, `/previous.html`,
`/missed.html`, `/data.html`, `/room.html?code=...` (add `&demo=1` style testing with `?demo=1` for demo guests).

## Known limits
WebRTC mesh (everyone connected to everyone) is good for about 6 people; use an SFU such as LiveKit for more.
Eye contact corrects small glances only, and needs good light. No email verification yet.

## Data page
Starts empty. Upload CSV, Excel or JSON, paste data, click **My meeting data** (built from your real meeting history),
or **Example** for fake sample numbers. **Save** keeps a dataset in your account; pick it later from *Saved datasets*.

## Room themes
In a meeting, press **Room theme** and pick Cozy sand, Velvet & palms or Pastel night. Everyone in the meeting sees the change,
and people who join later get the current theme. Themes are defined in `THEMES` inside `public/room.html`.

## Page themes
On every page except the meeting room there is a **Theme** button (bottom left). It switches between Sand, Lotus, Night windows,
Red arch and Wildflowers, using the photos in `public/themes/`. The choice is saved in the browser.
The meeting room has its own 3D room themes (button **Room theme**). To add a theme, add a photo to `public/themes/`,
a `html[data-theme=...]` block in `public/style.css`, and one line in the list at the top of `public/theme.js`.

## Data page extras
**Export report** (HTML with chart, statistics and data; print it to PDF), **Export CSV**, a table preview of the loaded data, and a real-time chart that plots your live microphone level (or streams your data rows when there is no microphone).

## Room size
Up to 7 people sit on the sofa, armchairs and stools; up to 15 more stand along the back wall. Video uses direct connections between everyone (good for about 6 people).

## Tests
`npm test` runs the server smoke test (accounts, meetings, missed meetings, live rooms, ICE). `npm run test:charts` runs the chart module tests (every chart type, shared-chart exploring, real-time data, exports).

## Meeting table room
In a meeting, **Room theme > Meeting table** seats up to 9 people around an oval table (more people stand at the back). Everyone walks to their new seat when the theme changes.
