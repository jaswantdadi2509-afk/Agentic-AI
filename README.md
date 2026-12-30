# RoutePulse AI — Smart Mobility & Dynamic Last-Mile Delivery Optimizer

## 1. Problem Statement
Urban delivery fleets rely on static routes and manual dispatching, causing missed delivery windows, wasted fuel, and slow responses to traffic congestion, weather, or vehicle breakdowns.

## 2. Solution Overview
**RoutePulse AI** is a full-stack Agentic AI command center powered by **Google Gemini (`gemini-2.5-flash`)** and **OpenStreetMap/Leaflet**. Dispatchers can:
- Monitor and manage live urban deliveries with real latitude/longitude coordinates.
- Simulate real-world disruptions (*Heavy Traffic Congestion*, *Vehicle Breakdown*, *Urgent Medical SLA Surge*) in one click.
- Trigger multi-stop AI route optimization that returns a sequenced stop order, updated ETAs, driver reassignments, time/fuel savings, risk score, step-by-step reasoning trace, and an executive summary.
- Visualize baseline vs. optimized routes interactively on a live Leaflet map.
- Review persisted optimization runs in an auditable `/History` log.

## 3. Tech Stack
- **Frontend (`/client`):** React.js, Vite, React Router v6, Tailwind CSS (Dark/Light mode), Axios, Lucide React, `react-leaflet` + `leaflet` (OpenStreetMap).
- **Backend (`/server`):** Node.js (ES Modules), Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `zod`, `cors`, `dotenv`, `@google/genai`.
- **Database:** Supabase PostgreSQL (`pg` pool via `process.env.DATABASE_URL`).

## 4. Local Setup

### Environment Variables
1. Copy `server/.env.example` → `server/.env`:
   ```env
   PORT=5000
   CLIENT_URL=http://localhost:5173
   DATABASE_URL=postgresql://postgres:password@db.your-project.supabase.co:5432/postgres
   JWT_SECRET=your_long_random_secret
   GEMINI_API_KEY=your_gemini_api_key
   ```
2. Copy `client/.env.example` → `client/.env`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```

### Install, Seed & Run
```bash
# Backend
cd server
npm install
npm run seed
npm run dev

# Frontend (new terminal)
cd client
npm install
npm run dev
```
Open `http://localhost:5173`, create a dispatcher account, and open `/Dashboard`.

## 5. Deployment

### Backend on Render
1. Create a new **Web Service** pointing to the `/server` directory.
2. **Build Command:** `npm install`
3. **Start Command:** `npm start`
4. Add environment variables: `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLIENT_URL` (your Vercel frontend URL), and `PORT=5000`.
5. Run `npm run seed` once via the Render Shell (or locally against your Supabase DB).

### Frontend on Vercel
1. Import the repository and set the **Root Directory** to `client`.
2. **Framework Preset:** Vite (`npm run build`, output `dist`).
3. Add environment variable: `VITE_API_URL=https://your-render-service.onrender.com`.
4. Deploy and copy the resulting Vercel URL into Render's `CLIENT_URL` setting.
