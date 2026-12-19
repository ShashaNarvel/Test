const assert = require('assert');
process.env.DATA_FILE = require('path').join(require('os').tmpdir(), 'notes-test-' + Date.now() + '.json');
const server = require('./server');

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const call = async (path, method = 'GET', body, token) => {
    const r = await fetch(base + path, {
      method, body: body && JSON.stringify(body),
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    });
    return { status: r.status, data: await r.json() };
  };
  const creds = { username: 'alice', password: 'secret123' };

  assert.equal((await call('/notes')).status, 401);
  assert.equal((await call('/register', 'POST', creds)).status, 201);
  assert.equal((await call('/register', 'POST', creds)).status, 409);
  assert.equal((await call('/login', 'POST', { ...creds, password: 'wrongpass' })).status, 401);
  const { token } = (await call('/login', 'POST', creds)).data;
  assert.equal((await call('/me', 'GET', null, token)).data.username, 'alice');
  assert.deepEqual((await call('/notes', 'POST', { text: 'hi' }, token)).data.notes, ['hi']);
  assert.deepEqual((await call('/notes/0', 'DELETE', null, token)).data.notes, []);
  assert.equal((await call('/notes/0', 'DELETE', null, token)).status, 404);
  assert.equal((await fetch(base + '/')).status, 200);
  await call('/logout', 'POST', {}, token);
  assert.equal((await call('/me', 'GET', null, token)).status, 401);
  console.log('All tests passed');
  server.close();
});
