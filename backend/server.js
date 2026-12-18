const http = require('http');

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ message: 'Hello from the backend!' }));
}).listen(3000, () => console.log('Backend on http://localhost:3000'));
