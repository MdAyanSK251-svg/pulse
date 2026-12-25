FROM node:22-slim AS web
WORKDIR /web
COPY frontend/ .
RUN npm install && npm run build

FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py .
COPY --from=web /web/dist frontend/dist
CMD uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}
