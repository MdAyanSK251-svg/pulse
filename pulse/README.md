# Pulse: React + FastAPI + SQLite

## Run on your computer
Terminal 1:  pip install -r requirements.txt && uvicorn main:app --reload
Terminal 2:  cd frontend && npm install && npm run dev   (open the link it prints)

## Deploy on Render
1. Push this folder to a GitHub repo (main.py and Dockerfile at the top level).
2. Render dashboard > New > Web Service > pick the repo.
3. Language: Docker. Instance type: Free. Health check path: /api/health. Deploy.

Free tier: sleeps after 15 idle minutes, and the SQLite data is erased on
sleep, restart or redeploy.
