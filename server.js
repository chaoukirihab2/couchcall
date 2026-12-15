// Couchcall server: accounts, meeting history, live rooms (Socket.IO) and WebRTC signaling.
const express = require('express'), http = require('http'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const { Server } = require('socket.io');
let nodemailer = null; try { nodemailer = require('nodemailer'); } catch (e) {}
const app = express(), srv = http.createServer(app), io = new Server(srv);
app.set('trust proxy', 1);
app.use((req, res, next) => req.path === '/api/datasets' ? next() : express.json({ limit: '20kb' })(req, res, next));

/* ---------- tiny JSON database (swap for Postgres/Mongo later) ---------- */
const FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'db.json');
let db = { secret: crypto.randomBytes(32).toString('hex'), users: [], meetings: [] };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch (e) {}
const SECRET = process.env.SECRET || db.secret;
function save() { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); } catch (e) { console.error('save failed:', e.message); } }
save();

/* ---------- email (optional: set SMTP_URL) ---------- */
const mailer = nodemailer && process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null;
const FROM = process.env.MAIL_FROM || 'Couchcall <no-reply@couchcall.app>';
const base = req => process.env.BASE_URL || (req.protocol + '://' + req.get('host'));
function mail(to, subject, text) {
  if (!mailer) return Promise.resolve(false);
  return mailer.sendMail({ from: FROM, to, subject: String(subject).replace(/[\r\n]+/g, ' '), text }).then(() => true).catch(e => { console.error('mail failed:', e.message); return false; });
}

/* ---------- helpers ---------- */
const rid = () => crypto.randomBytes(8).toString('hex');
const sign = v => crypto.createHmac('sha256', SECRET).update(v).digest('hex');
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
const clean = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const pub = u => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const bad = (res, msg, code) => res.status(code || 400).json({ error: msg });
function makeToken(uid) { const b = uid + '.' + (Date.now() + 7 * 864e5); return b + '.' + sign(b); }
function readToken(t) {
  const p = String(t || '').split('.'); if (p.length !== 3) return null;
  const a = Buffer.from(sign(p[0] + '.' + p[1])), c = Buffer.from(p[2]);
  if (a.length !== c.length || !crypto.timingSafeEqual(a, c) || +p[1] < Date.now()) return null;
  return db.users.find(u => u.id === p[0]) || null;
}
const cookies = h => Object.fromEntries(String(h || '').split(';').map(x => x.trim().split(/=(.*)/s).slice(0, 2)).filter(x => x[0]));
const hits = {};
function limited(req) { const k = req.ip, n = Date.now(); hits[k] = (hits[k] || []).filter(t => n - t < 60000); hits[k].push(n); return hits[k].length > 10; }
function setSession(req, res, u) { res.cookie('cc', makeToken(u.id), { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 7 * 864e5 }); }
function auth(req, res, next) { const u = readToken(cookies(req.headers.cookie).cc); if (!u) return bad(res, 'Please sign in', 401); req.user = u; next(); }

/* ---------- accounts ---------- */
app.post('/api/signup', (req, res) => {
  if (limited(req)) return bad(res, 'Too many attempts, wait a minute', 429);
  const b = req.body || {}, name = clean(b.name, 40), email = clean(b.email, 254).toLowerCase(), pw = String(b.password || '');
  const role = ['Student', 'Teacher', 'Professional'].includes(b.role) ? b.role : 'Student';
  if (name.length < 2) return bad(res, 'Please enter your name');
  if (!EMAIL.test(email)) return bad(res, 'Enter a valid email address');
  if (pw.length < 8 || pw.length > 100) return bad(res, 'Password must be at least 8 characters');
  if (db.users.some(u => u.email === email)) return bad(res, 'This email already has an account');
  const salt = crypto.randomBytes(16).toString('hex');
  const u = { id: rid(), name, email, role, salt, hash: hash(pw, salt), created: Date.now() };
  db.users.push(u); save(); setSession(req, res, u); res.json({ user: pub(u) });
});
app.post('/api/login', (req, res) => {
  if (limited(req)) return bad(res, 'Too many attempts, wait a minute', 429);
  const b = req.body || {}, email = clean(b.email, 254).toLowerCase(), pw = String(b.password || '').slice(0, 100);
  const u = db.users.find(x => x.email === email), h = hash(pw, u ? u.salt : 'none');
  const ok = u && Buffer.from(h).length === Buffer.from(u.hash).length && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.hash));
  if (!ok) return bad(res, 'Wrong email or password', 401);
  setSession(req, res, u); res.json({ user: pub(u) });
});
app.post('/api/logout', (req, res) => { res.clearCookie('cc'); res.json({ ok: 1 }); });
app.post('/api/forgot', (req, res) => {
  if (limited(req)) return bad(res, 'Too many attempts, wait a minute', 429);
  if (!mailer) return res.json({ ok: 1, mailer: false });
  const email = clean((req.body || {}).email, 254).toLowerCase(), u = db.users.find(x => x.email === email);
  if (u) {
    const t = crypto.randomBytes(32).toString('hex');
    u.reset = { h: crypto.createHash('sha256').update(t).digest('hex'), exp: Date.now() + 36e5 }; save();
    mail(u.email, 'Reset your Couchcall password', 'Reset your password here (valid for 1 hour):\n' + base(req) + '/reset.html?token=' + t);
  }
  res.json({ ok: 1, mailer: true });
});
app.post('/api/reset', (req, res) => {
  if (limited(req)) return bad(res, 'Too many attempts, wait a minute', 429);
  const b = req.body || {}, pw = String(b.password || ''), h = crypto.createHash('sha256').update(String(b.token || '')).digest('hex');
  const u = db.users.find(x => x.reset && x.reset.h === h && x.reset.exp > Date.now());
  if (!u) return bad(res, 'This reset link is invalid or has expired');
  if (pw.length < 8 || pw.length > 100) return bad(res, 'Password must be at least 8 characters');
  u.salt = crypto.randomBytes(16).toString('hex'); u.hash = hash(pw, u.salt); delete u.reset; save();
  setSession(req, res, u); res.json({ user: pub(u) });
});
app.get('/api/datasets', auth, (req, res) => res.json({ datasets: (db.datasets || []).filter(d => d.uid === req.user.id).map(d => ({ id: d.id, name: d.name, at: d.at })) }));
app.get('/api/datasets/:id', auth, (req, res) => {
  const d = (db.datasets || []).find(x => x.id === req.params.id && x.uid === req.user.id);
  if (!d) return bad(res, 'Dataset not found', 404);
  res.json({ csv: d.csv, name: d.name });
});
app.post('/api/datasets', auth, express.json({ limit: '400kb' }), (req, res) => {
  db.datasets = db.datasets || [];
  const b = req.body || {}, csv = String(b.csv || '');
  if (csv.length < 3 || csv.length > 300000) return bad(res, 'The dataset is empty or too large (max 300 KB)');
  if (db.datasets.filter(d => d.uid === req.user.id).length >= 20) return bad(res, 'You can keep 20 datasets');
  db.datasets.push({ id: rid(), uid: req.user.id, name: clean(b.name, 60) || 'Dataset', csv, at: Date.now() });
  save(); res.json({ ok: 1 });
});
app.get('/api/me', auth, (req, res) => res.json({ user: pub(req.user) }));

/* ---------- meetings ---------- */
const newCode = () => { let c; do { c = Array.from(crypto.randomBytes(6), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''); } while (db.meetings.some(m => m.code === c)); return c; };
function view(m, u) {
  const inv = m.invited.includes(u.email), host = m.hostId === u.id;
  return { code: m.code, title: m.title, host: m.hostName, hostEmail: inv || host ? m.hostEmail : undefined, isHost: host, invited: inv && !host,
    joined: !!m.attendees[u.id], scheduledAt: m.scheduledAt, startedAt: m.startedAt, endedAt: m.endedAt, people: Object.keys(m.attendees).length,
    invitedEmails: host ? m.invited : undefined, status: m.endedAt ? 'ended' : m.startedAt ? 'live' : 'upcoming',
    duration: m.startedAt ? (m.endedAt || Date.now()) - m.startedAt : 0, created: m.created };
}
app.post('/api/meetings', auth, (req, res) => {
  const u = req.user, b = req.body || {};
  const raw = Array.isArray(b.invited) ? b.invited : String(b.invited || '').split(/[,;\s]+/);
  const inv = [...new Set(raw.map(e => clean(e, 254).toLowerCase()).filter(e => EMAIL.test(e)))].slice(0, 50);
  const t = b.scheduledAt ? Date.parse(b.scheduledAt) : NaN;
  const m = { code: newCode(), title: clean(b.title, 80) || 'Untitled meeting', hostId: u.id, hostName: u.name, hostEmail: u.email, created: Date.now(),
    scheduledAt: isFinite(t) ? t : null, invited: inv, attendees: {}, startedAt: null, endedAt: null };
  db.meetings.push(m); save();
  const link = base(req) + '/room.html?code=' + m.code;
  inv.forEach(e => mail(e, 'Invitation: ' + m.title, u.name + ' invited you to "' + m.title + '"' + (m.scheduledAt ? ' on ' + new Date(m.scheduledAt).toUTCString() : '') + '.\nJoin: ' + link + '\nMeeting code: ' + m.code));
  res.json({ meeting: view(m, u), mailed: !!mailer && inv.length > 0 });
});
app.get('/api/meetings', auth, (req, res) => {
  const u = req.user;
  res.json({ meetings: db.meetings.filter(m => m.hostId === u.id || m.attendees[u.id] || m.invited.includes(u.email))
    .sort((a, b) => b.created - a.created).map(m => view(m, u)) });
});
app.get('/api/ice', auth, (req, res) => {
  const ice = [{ urls: 'stun:stun.l.google.com:19302' }], t = String(process.env.TURN_URLS || '').split(',').map(x => x.trim()).filter(Boolean);
  if (t.length && process.env.TURN_USERNAME) ice.push({ urls: t, username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL || '' });
  res.json({ iceServers: ice });
});
app.get('/api/config', (req, res) => res.json({ baseUrl: (process.env.BASE_URL || '').replace(/\/+$/, '') }));
app.get('/healthz', (req, res) => res.send('ok'));
app.get('/r/:code', (req, res) => res.redirect('/room.html?code=' + encodeURIComponent(String(req.params.code).slice(0, 12))));
app.use(express.static(path.join(__dirname, 'public')));

/* ---------- live rooms: presence, events, WebRTC signaling ---------- */
io.use((s, next) => { s.user = readToken(cookies(s.handshake.headers.cookie).cc); next(); });
const rooms = {};
io.on('connection', s => {
  const u = s.user; let code = null, meet = null;
  const push = () => io.to(code).emit('peers', Object.entries(rooms[code] || {}).map(([id, p]) => ({ id, p })));
  s.on('join', c => {
    if (!u) return s.emit('denied');
    const m = db.meetings.find(x => x.code === String(c || '').toUpperCase().slice(0, 12));
    if (!m) return s.emit('denied');
    meet = m; code = m.code; s.join(code);
    (rooms[code] = rooms[code] || {})[s.id] = { n: u.name.slice(0, 14) };
    const now = Date.now(), old = m.attendees[u.id];
    m.startedAt = m.startedAt || now; m.endedAt = null;
    m.attendees[u.id] = { name: u.name, joinedAt: (old && old.joinedAt) || now, leftAt: null };
    save(); push();
    if (m.theme) s.emit('ev', { t: 'theme', d: { t: m.theme }, from: 'server' });
  });
  s.on('pres', p => {
    if (!code || !rooms[code] || !rooms[code][s.id] || !p || typeof p !== 'object') return;
    rooms[code][s.id] = { n: u.name.slice(0, 14), h: !!p.h, m: p.m !== false, s: !!p.s, c: p.c !== false }; push();
  });
  s.on('ev', m => { if (code && meet && m && m.t === 'theme' && ['sand', 'velvet', 'pastel', 'table'].includes(m.d && m.d.t)) meet.theme = m.d.t; if (code && m && JSON.stringify(m.d || '').length < 6000) io.to(code).emit('ev', { t: String(m.t).slice(0, 20), d: m.d, from: s.id }); });
  s.on('sig', m => { if (code && m && rooms[code] && rooms[code][m.to]) io.to(m.to).emit('sig', { from: s.id, data: m.data }); });
  s.on('disconnect', () => {
    if (!code || !rooms[code]) return;
    delete rooms[code][s.id];
    if (meet && meet.attendees[u.id]) meet.attendees[u.id].leftAt = Date.now();
    if (!Object.keys(rooms[code]).length) { delete rooms[code]; if (meet) meet.endedAt = Date.now(); } else push();
    save();
  });
});
const port = process.env.PORT || 3000;
srv.listen(port, () => console.log('Couchcall running on port ' + port));
