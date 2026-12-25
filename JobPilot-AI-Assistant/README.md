# JobPilot AI Assistant

A React + Express job-search workspace. The project is organized into two application folders:

- `client/` — React, Vite, pages, components, state and API client.
- `server/` — Express API, MongoDB models, authentication, AI integrations, job services and background queue.

The root `package.json` uses npm workspaces so you can install and run both applications from the project root.

## Requirements

- Node.js 20 or newer
- npm
- MongoDB (local or MongoDB Atlas)
- Redis only if you want the optional auto-apply queue
- Google OAuth Client ID for Google sign-in
- Groq and Adzuna credentials for those optional integrations

## 1. Install dependencies

Run these commands from the project root:

```bash
npm install
```

## 2. Configure environment variables

Create the server environment file:

```bash
# Windows PowerShell
Copy-Item server/.env.example server/.env
```

Create the client environment file:

```powershell
Copy-Item client/.env.example client/.env
```

Fill in the values:

- `server/.env`: `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and `GOOGLE_CLIENT_ID`.
- `client/.env`: `VITE_GOOGLE_CLIENT_ID` and optionally `VITE_API_URL`.
- Use the same Google Web Client ID for `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID`.
- Keep Google client secrets (if you create one), database credentials, JWT secrets and AI API keys on the server. Never put secrets in `VITE_*` variables.

## 3. Set up Google Sign-In

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a Google Cloud project.
3. Configure the OAuth consent screen / Google Auth Platform branding and audience.
4. Create an OAuth Client ID of type **Web application**.
5. Add these Authorized JavaScript origins:
   - `http://localhost:5173`
   - Your production frontend origin when deploying.
6. Copy the Web Client ID into both environment files as described above.
7. Restart the development servers after changing environment variables.

The client uses Google Identity Services to obtain an ID credential. The server verifies that credential with Google's library and checks the token audience and verified email before creating or linking a JobPilot account. The application then issues its own seven-day JWT. A Google-only account can sign in with Google; it does not receive a local password automatically.

## 4. Start the application

Start MongoDB first, then run from the project root:

```bash
npm run dev
```

- Client: `http://localhost:5173`
- API: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

## 5. Production build

```bash
npm run build
npm start
```

Set `NODE_ENV=production` and the required server environment variables in your deployment environment. Express serves the built client from `client/dist`.

## Notes

- Redis is optional; queue-based automation is unavailable when Redis is not configured.
- Job search requires Adzuna credentials.
- AI features require the relevant server-side AI API key.
- Existing email/password authentication remains available alongside Google sign-in.
- Uploaded resumes are stored under `server/uploads/`; the folder is excluded from version control.
- Never commit `.env` files, database credentials, API keys, JWT secrets, or user-uploaded resumes.
