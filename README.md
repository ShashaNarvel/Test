# Test
## Features
- Register / log in / log out (passwords hashed with scrypt, random session tokens)
- Per-user notes, only accessible when logged in

## Run
1. `cd backend && npm start` (needs Node)
2. Open `frontend/index.html` in a browser, register, log in.

`cd backend && npm test` runs the API tests. Data is kept in memory and resets when the backend restarts.
