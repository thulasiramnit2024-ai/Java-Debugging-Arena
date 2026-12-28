# Java Debugging Arena

Full-stack React, Express, Socket.IO and MongoDB competition platform.

## Setup

1. Copy `.env.example` to `.env` and configure MongoDB and Judge0.
2. Run `npm install` in the root, `frontend`, and `backend`.
3. Run `npm run dev` from the root.
4. Open `http://localhost:5173`.

`POST /api/auth/register` creates a participant. Use the MongoDB seed script to create an admin:

```bash
cd backend
npm run seed
```
