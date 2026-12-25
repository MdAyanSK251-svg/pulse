import os, sqlite3, time
from contextlib import closing
from fastapi import FastAPI, Header, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

DB = os.getenv("DB_PATH", "app.db")
START = time.time()
stats = {"requests": 0, "total_ms": 0.0}
seen: dict[str, float] = {}

def db():
    con = sqlite3.connect(DB, timeout=5)
    con.row_factory = sqlite3.Row
    return closing(con)

with db() as con:
    con.execute("PRAGMA journal_mode=WAL")
    con.execute("""CREATE TABLE IF NOT EXISTS messages(
        id INTEGER PRIMARY KEY, name TEXT NOT NULL, text TEXT NOT NULL,
        created REAL NOT NULL)""")

app = FastAPI(title="Pulse API")
app.add_middleware(GZipMiddleware, minimum_size=500)

@app.middleware("http")
async def timing(request: Request, call_next):
    t = time.perf_counter()
    res = await call_next(request)
    if request.url.path.startswith("/api/"):
        ms = (time.perf_counter() - t) * 1000
        stats["requests"] += 1
        stats["total_ms"] += ms
        res.headers["Server-Timing"] = f"app;dur={ms:.1f}"
    return res

class Message(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=30)
    text: str = Field(min_length=1, max_length=200)

@app.get("/api/health")
def health():
    return {"ok": True}

@app.get("/api/stats")
async def get_stats(x_client_id: str = Header("anon", max_length=64)):
    now = time.time()
    seen[x_client_id] = now
    for key, last in list(seen.items()):
        if now - last > 10:
            del seen[key]
    n = stats["requests"]
    return {"online": len(seen), "requests": n,
            "avg_ms": round(stats["total_ms"] / n, 1) if n else 0,
            "uptime": int(now - START)}

@app.get("/api/messages")
def list_messages():
    with db() as con:
        rows = con.execute("SELECT * FROM messages ORDER BY id DESC LIMIT 30")
        return [dict(r) for r in rows]

@app.post("/api/messages", status_code=201)
def add_message(m: Message):
    with db() as con, con:
        con.execute("INSERT INTO messages(name,text,created) VALUES(?,?,?)",
                    (m.name, m.text, time.time()))
    return {"ok": True}

if os.path.isdir("frontend/dist"):
    app.mount("/", StaticFiles(directory="frontend/dist", html=True))
