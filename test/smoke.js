// Run with: npm install && npm test   (starts the server on a spare port and checks the main flows)
const { spawn } = require('child_process'), { io } = require('socket.io-client'), os = require('os'), path = require('path');
const PORT = 4567, B = 'http://localhost:' + PORT;
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT, DB_FILE: path.join(os.tmpdir(), 'cc-test-' + Date.now() + '.json') }, stdio: 'inherit' });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function call(p, body, cookie) {
  const r = await fetch(B + '/api/' + p, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const c = (r.headers.getSetCookie ? r.headers.getSetCookie() : []).map(x => x.split(';')[0]).join('; ');
  return { s: r.status, j: await r.json().catch(() => ({})), c };
}
(async () => {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(B + '/healthz')).ok) break; } catch (e) {} await sleep(250); }
  const a = await call('signup', { name: 'Alice Host', email: 'alice@test.dev', password: 'password123' });
  const b = await call('signup', { name: 'Bob Guest', email: 'bob@test.dev', password: 'password123' });
  ok(a.s === 200 && a.c.startsWith('cc='), 'sign up sets a session cookie');
  ok((await call('signup', { name: 'Alice Again', email: 'alice@test.dev', password: 'password123' })).s === 400, 'duplicate email is rejected');
  ok((await call('login', { email: 'alice@test.dev', password: 'wrong-password' })).s === 401, 'wrong password is rejected');
  ok((await call('me')).s === 401, 'no cookie means not signed in');
  ok((await call('me', null, a.c)).j.user.name === 'Alice Host', 'cookie identifies the user');
  const m = (await call('meetings', { title: 'Test class', invited: 'bob@test.dev' }, a.c)).j.meeting;
  ok(m && m.code.length === 6, 'meeting is created with a 6 character code');
  let bm = (await call('meetings', null, b.c)).j.meetings;
  ok(bm.length === 1 && bm[0].invited && bm[0].status === 'upcoming', 'invited user sees the upcoming meeting');
  const sock = io(B, { extraHeaders: { cookie: a.c } });
  sock.emit('join', m.code); await sleep(500);
  bm = (await call('meetings', null, b.c)).j.meetings;
  ok(bm[0].status === 'live' && !bm[0].joined, 'meeting is live and shows as missed for the guest who has not joined');
  const bad = io(B); let denied = false; bad.on('denied', () => denied = true); bad.emit('join', m.code); await sleep(400);
  ok(denied, 'a socket without an account is denied');
  sock.close(); await sleep(500);
  bm = (await call('meetings', null, b.c)).j.meetings;
  ok(bm[0].status === 'ended', 'meeting ends when the last person leaves');
  ok((await call('ice', null, a.c)).j.iceServers.length >= 1, 'ICE servers are provided');
  console.log(fails ? fails + ' check(s) FAILED' : 'All checks passed');
  srv.kill(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); srv.kill(); process.exit(1); });
