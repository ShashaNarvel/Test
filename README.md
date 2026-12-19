# Test
## Features
- Register / log in / log out (passwords hashed with scrypt, random session tokens)
- Per-user notes you can add and delete, only accessible when logged in

## Run
1. `cd backend && npm start` (needs Node)
2. Open http://localhost:3000, register, log in.

`cd backend && npm test` runs the API tests. Users and notes are saved to `backend/data.json` (no database); you must log in again after a restart.
