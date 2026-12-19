const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// shortcut: a JSON file instead of a database, rewritten on every change; fine for a demo, upgrade for real traffic
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const saved = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) : {};
const users = new Map(Object.entries(saved.users || {}));   // username -> { salt, hash }
const notes = new Map(Object.entries(saved.notes || {}));   // username -> [text]
const sessions = new Map();                                 // token -> username (logout on restart)
const save = () => fs.writeFileSync(DATA_FILE, JSON.stringify({ users: Object.fromEntries(users), notes: Object.fromEntries(notes) }));

const PAGE = path.join(__dirname, '..', 'frontend', 'index.html');

const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');

const send = (res, code, body) => {
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE', 'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(body));
};

const readBody = (req) => new Promise((resolve) => {
  let data = '';
  req.on('data', (c) => { data += c; if (data.length > 1e5) req.destroy(); });
  req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
});

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(fs.readFileSync(PAGE));
  }
  const body = req.method === 'POST' ? await readBody(req) : {};
  const route = `${req.method} ${req.url}`;

  if (route === 'POST /register' || route === 'POST /login') {
    const { username, password } = body;
    if (typeof username !== 'string' || typeof password !== 'string' || username.length < 3 || password.length < 6)
      return send(res, 400, { error: 'Username min 3 chars, password min 6 chars' });

    if (route === 'POST /register') {
      if (users.has(username)) return send(res, 409, { error: 'Username taken' });
      const salt = crypto.randomBytes(16).toString('hex');
      users.set(username, { salt, hash: hash(password, salt) });
      notes.set(username, []);
      save();
      return send(res, 201, { message: 'Registered' });
    }

    const u = users.get(username);
    const ok = u && crypto.timingSafeEqual(Buffer.from(u.hash), Buffer.from(hash(password, u.salt)));
    if (!ok) return send(res, 401, { error: 'Invalid credentials' });
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, username);
    return send(res, 200, { token });
  }

  // everything below needs a valid token
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const user = sessions.get(token);
  if (!user) return send(res, 401, { error: 'Not logged in' });

  if (route === 'GET /me') return send(res, 200, { username: user });
  if (route === 'POST /logout') { sessions.delete(token); return send(res, 200, { message: 'Logged out' }); }
  if (route === 'GET /notes') return send(res, 200, { notes: notes.get(user) });
  if (route === 'POST /notes') {
    if (typeof body.text !== 'string' || !body.text.trim()) return send(res, 400, { error: 'Text required' });
    notes.get(user).push(body.text.trim().slice(0, 500));
    save();
    return send(res, 201, { notes: notes.get(user) });
  }
  const del = req.method === 'DELETE' && req.url.match(/^\/notes\/(\d+)$/);
  if (del) {
    const list = notes.get(user);
    if (+del[1] >= list.length) return send(res, 404, { error: 'Not found' });
    list.splice(+del[1], 1);
    save();
    return send(res, 200, { notes: list });
  }
  send(res, 404, { error: 'Not found' });
});

if (require.main === module) server.listen(3000, () => console.log('Backend on http://localhost:3000'));
module.exports = server;
