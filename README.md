# Weather Forecasting App

A full-stack weather forecasting application with a FastAPI backend and a React + Vite frontend.

The app uses global weather data from Open-Meteo and geocoding to provide:
- current weather conditions
- 7-day daily forecast
- worldwide location search and live suggestions
- forecast confidence score
- AI-style insights based on weather conditions

## Project Structure

- `backend/`
  - `main.py` — FastAPI backend
  - `requirements.txt` — Python dependencies
- `frontend/`
  - `src/` — React application source
  - `package.json` — frontend dependencies and scripts
  - `vite.config.js` — frontend dev server proxy

## Prerequisites

- Python 3.10+ (recommended 3.11+)
- Node.js 18+ (recommended 20+)
- npm package manager

## Local Setup

### 1. Install backend dependencies

```powershell
cd "c:\Users\sruju\weather Forecasting\backend"
python -m venv venv
venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements.txt
```

### 2. Install frontend dependencies

```powershell
cd "c:\Users\sruju\weather Forecasting\frontend"
npm install
```

## Running Locally

### Start the backend server

```powershell
cd "c:\Users\sruju\weather Forecasting\backend"
venv\Scripts\Activate.ps1
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend will be available at `http://localhost:8000`.

### Start the frontend server

```powershell
cd "c:\Users\sruju\weather Forecasting\frontend"
npm run dev -- --host 0.0.0.0
```

The frontend will be available at the URL shown in the terminal, typically `http://localhost:5173`.

## API Endpoints

### `GET /api/weather`

Returns weather data and insights for a location.

Query parameters:
- `city` — optional location name
- `lat` — optional latitude
- `lon` — optional longitude

Examples:
- `http://localhost:8000/api/weather`
- `http://localhost:8000/api/weather?city=London`
- `http://localhost:8000/api/weather?lat=51.5074&lon=-0.1278`

### `GET /api/locations`

Returns live location suggestions for the frontend search box.

Query parameter:
- `query` — search string for city/state/country

Example:
- `http://localhost:8000/api/locations?query=New%20York`

## Deployment Notes

### GitHub Repository

To push this project to GitHub:

```powershell
cd "c:\Users\sruju\weather Forecasting"
git add .
git commit -m "Add weather forecasting app"
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```

### Recommended Hosting

- Frontend: Vercel, Netlify, GitHub Pages
- Backend: Render, Railway, Fly.io, Heroku

If you deploy the frontend separately, ensure the backend base URL is configured properly or proxied via Vite.

## Notes

- The app relies on external weather and geocoding APIs, so forecast accuracy depends on the data provider.
- The backend includes fallback location resolution from IP if no city is provided.
- A confidence indicator is provided to help users understand the forecast reliability.

## Troubleshooting

- If the frontend cannot fetch suggestions, verify the backend is running and the `/api` proxy is active.
- If ports are in use, change the frontend port in the Vite terminal or use `npm run dev -- --port <port>`.
- Ensure the Python virtual environment is activated before running backend commands.

## License

Add your chosen license here.
