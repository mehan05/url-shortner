# Shorty — URL Shortener

A full-stack URL shortener built with **Next.js + Tailwind CSS** on the frontend and **Node.js, Express, TypeScript, Zod, JWT, and PostgreSQL** on the backend.



## How It Works

1. **Authentication (JWT + Zod)**: Users register or sign in via `/api/v1/auth/register` and `/api/v1/auth/login`. Incoming payloads are validated with Zod, passwords are hashed with `bcryptjs`, and the API issues a signed JWT.
2. **Shortening URLs**: Creating a link (`POST /api/v1/urls`) validates the destination URL, optional custom alias, and optional expiration date. Signed-in users have links linked to their `user_id` so they appear in their dashboard.
3. **Redirects & Click Tracking**: Visiting `GET /:code` checks if the link exists and hasn't expired, increments `total_clicks` and `last_accessed_at` in PostgreSQL, and redirects (`302`) to the original URL.
4. **Link Management & Stats**: Signed-in users can search, paginate, inspect click stats, and delete their own links from the frontend.

## Quick Start

### Option 1: Local Dev with Postgres in Docker

1. Start PostgreSQL:
   ```bash
   npm run db:up
   ```
2. Build and run database migrations:
   ```bash
   npm run build
   npm run migrate
   ```
3. Start both backend (`:8080`) and frontend (`:3000`) with one command:
   ```bash
   npm run dev
   ```

### Option 2: Full Stack with Docker Compose

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Create a user account and return JWT |
| `POST` | `/api/v1/auth/login` | Public | Sign in and return JWT |
| `GET` | `/api/v1/auth/me` | Required | Get current user profile |
| `POST` | `/api/v1/urls` | Optional | Shorten a URL |
| `GET` | `/api/v1/urls` | Required | List authenticated user's links |
| `GET` | `/api/v1/urls/:code/stats` | Public | View click stats for a short code |
| `DELETE` | `/api/v1/urls/:code` | Required | Delete a link you own |
| `GET` | `/:code` | Public | Redirect to original URL (`302`) |
| `GET` | `/healthz`, `/readyz` | Public | Liveness and DB readiness checks |

## Tests

```bash
npm test
```
