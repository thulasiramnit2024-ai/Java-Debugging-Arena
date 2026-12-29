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

## Render deployment

Deploy the backend and frontend as separate Render services:

1. Create a **Web Service** from this repository for the backend. Set **Root Directory** to `backend`, **Build Command** to `npm ci`, and **Start Command** to `npm start`.
2. Add backend environment variables: `MONGODB_URI` (your MongoDB Atlas connection string), `JWT_SECRET` (a long random secret), and `CLIENT_ORIGIN` (the frontend's Render URL, added after creating the static site). Add `JUDGE0_KEY` and `JUDGE0_HOST` if code execution is needed.
3. Create a **Static Site** from the same repository. Leave **Root Directory** blank, set **Build Command** to `npm run build`, and **Publish Directory** to `frontend/dist`.
4. Set the static site's `VITE_API_URL` environment variable to the backend's Render URL, for example `https://your-api.onrender.com` (no `/api` suffix). Save and redeploy the static site.
5. Set the backend's `CLIENT_ORIGIN` to the static site's exact `https://...onrender.com` URL and redeploy the backend.

The frontend build installs its own dependencies, including Vite. MongoDB Atlas must allow connections from the backend service.
