# Van-Sales-Mobile-Application

Monorepo containing the web admin panel, mobile app, and backend server for journey plan management.

## Project Structure

- `admin-panel/`: Vite + React admin UI
- `mobile-app/`: Expo React Native mobile app
- `server/`: Node.js API server
- `server_old/`: archived/legacy server data

## Prerequisites

- Node.js 18+
- npm 9+

## Quick Start

### 1) Install dependencies

```bash
npm install
cd admin-panel && npm install
cd ../mobile-app && npm install
cd ../server && npm install
```

### 2) Configure environment files

- Copy `server/.env.example` to `server/.env` and fill values.
- Copy `admin-panel/.env.example` to `admin-panel/.env` if needed.
- Copy `mobile-app/.env.example` to `mobile-app/.env` if needed.

### 3) Run services

Backend server:

```bash
cd server
npm start
```

Admin panel:

```bash
cd admin-panel
npm run dev
```

Mobile app:

```bash
cd mobile-app
npm start
```

## Notes

- Runtime logs and local env files are git-ignored.
- Keep secrets only in local `.env` files.
