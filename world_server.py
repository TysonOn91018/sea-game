"""Serve the game and its independent, cross-device factory display. Python 3 only."""
import argparse
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import socket
import sqlite3
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit, parse_qs

ROOT = Path(__file__).resolve().parent
ROOM_RE = re.compile(r"^[A-Z0-9]{6}$")
FACTORY_RE = re.compile(r"^[A-Za-z0-9_-]{8,100}$")
PRODUCTS = {1: "apple", 2: "juice", 3: "computer"}


class APIError(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message


class WorldStore:
    def __init__(self, path):
        self.path = str(path)
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.lock = threading.RLock()
        self.changed = threading.Condition(self.lock)
        with self.connect() as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, created REAL);
                CREATE TABLE IF NOT EXISTS players(
                    id TEXT PRIMARY KEY, room TEXT, name TEXT, token_hash TEXT);
                CREATE TABLE IF NOT EXISTS factories(
                    room TEXT, id TEXT, player TEXT, name TEXT, stage INTEGER,
                    created REAL, PRIMARY KEY(room,id));
                CREATE TABLE IF NOT EXISTS events(
                    id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT, kind TEXT, data TEXT);
            """)

    def connect(self):
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        return db

    def room_exists(self, db, room):
        if not ROOM_RE.fullmatch(room) or not db.execute(
            "SELECT 1 FROM rooms WHERE code=?", (room,)
        ).fetchone():
            raise APIError(404, "房间不存在，请检查房间码。")

    def create_room(self):
        with self.lock, self.connect() as db:
            while True:
                code = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(6))
                if not db.execute("SELECT 1 FROM rooms WHERE code=?", (code,)).fetchone():
                    break
            db.execute("INSERT INTO rooms VALUES (?,?)", (code, time.time()))
            return {"room": code}

    def join(self, room, name):
        if not isinstance(name, str):
            raise APIError(400, "请输入玩家名字。")
        name = "".join(c for c in name.strip() if c.isprintable())[:24]
        if not name:
            raise APIError(400, "请输入玩家名字。")
        with self.lock, self.connect() as db:
            self.room_exists(db, room)
            player, token = secrets.token_hex(12), secrets.token_urlsafe(32)
            db.execute("INSERT INTO players VALUES (?,?,?,?)", (
                player, room, name, hashlib.sha256(token.encode()).hexdigest()))
            return {"room": room, "player": player, "name": name, "token": token}

    @staticmethod
    def factory(row):
        return {"id": row["id"], "player": row["player"], "name": row["name"],
                "stage": row["stage"], "type": PRODUCTS[row["stage"]],
                "created": row["created"]}

    def snapshot(self, room):
        with self.lock, self.connect() as db:
            self.room_exists(db, room)
            rows = db.execute("SELECT * FROM factories WHERE room=? ORDER BY created,id", (room,))
            factories = [self.factory(row) for row in rows]
            cursor = db.execute("SELECT COALESCE(MAX(id),0) FROM events WHERE room=?", (room,)).fetchone()[0]
            return {"room": room, "factories": factories, "cursor": cursor}

    def publish(self, room, token, data):
        factory_id, stage = data.get("id"), data.get("stage")
        if not isinstance(factory_id, str) or not FACTORY_RE.fullmatch(factory_id):
            raise APIError(400, "工厂编号无效。")
        if type(stage) is not int or stage not in PRODUCTS:
            raise APIError(400, "工厂等级无效。")
        with self.changed, self.connect() as db:
            self.room_exists(db, room)
            hashed = hashlib.sha256(token.encode()).hexdigest()
            player = db.execute("SELECT * FROM players WHERE room=? AND token_hash=?", (room, hashed)).fetchone()
            if not player or not hmac.compare_digest(player["token_hash"], hashed):
                raise APIError(401, "请重新加入房间。")
            existing = db.execute("SELECT * FROM factories WHERE room=? AND id=?", (room, factory_id)).fetchone()
            if existing and existing["player"] != player["id"]:
                raise APIError(403, "不能修改其他玩家的工厂。")
            if existing and stage <= existing["stage"]:
                return {"created": False, "factory": self.factory(existing)}
            if existing:
                db.execute("UPDATE factories SET stage=? WHERE room=? AND id=?", (stage, room, factory_id))
                kind = "factory_updated"
            else:
                count = db.execute("SELECT COUNT(*) FROM factories WHERE room=?", (room,)).fetchone()[0]
                if count >= 200:
                    raise APIError(409, "这个展示房间已满，请创建新房间。")
                db.execute("INSERT INTO factories VALUES (?,?,?,?,?,?)", (
                    room, factory_id, player["id"], player["name"], stage, time.time()))
                kind = "factory_created"
            row = db.execute("SELECT * FROM factories WHERE room=? AND id=?", (room, factory_id)).fetchone()
            factory = self.factory(row)
            db.execute("INSERT INTO events(room,kind,data) VALUES (?,?,?)", (
                room, kind, json.dumps(factory, ensure_ascii=False)))
            db.commit()
            self.changed.notify_all()
            return {"created": not bool(existing), "factory": factory}

    def events(self, room, after):
        with self.lock, self.connect() as db:
            return [dict(row) for row in db.execute(
                "SELECT * FROM events WHERE room=? AND id>? ORDER BY id LIMIT 200", (room, after))]


def lan_address():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("192.0.2.1", 80))  # Select the local route; no packet is sent.
            return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"


class WorldServer(ThreadingHTTPServer):
    daemon_threads = True


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, BrokenPipeError):
            pass

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def json_response(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        try:
            origin = self.headers.get("Origin")
            if origin and urlsplit(origin).netloc != self.headers.get("Host"):
                raise APIError(403, "不允许跨站写入。")
            if self.headers.get_content_type() != "application/json":
                raise APIError(415, "需要 JSON 请求。")
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                raise APIError(400, "请求长度无效。")
            if length < 0 or length > 16384:
                self.close_connection = True
                raise APIError(413, "请求过大。")
            try:
                data = json.loads(self.rfile.read(length))
                if not isinstance(data, dict):
                    raise ValueError()
            except (ValueError, UnicodeError):
                raise APIError(400, "请求内容无效。")
            path = urlsplit(self.path).path
            if path == "/api/rooms":
                return self.json_response(201, self.server.store.create_room())
            match = re.fullmatch(r"/api/rooms/([A-Z0-9]{6})/(players|factories)", path)
            if not match:
                raise APIError(404, "接口不存在。")
            room, action = match.groups()
            if action == "players":
                result = self.server.store.join(room, data.get("name"))
            else:
                auth = self.headers.get("Authorization", "")
                token = auth[7:] if auth.startswith("Bearer ") else ""
                result = self.server.store.publish(room, token, data)
            self.json_response(200, result)
        except APIError as error:
            self.close_connection = True
            self.json_response(error.status, {"error": error.message})

    def do_GET(self):
        parsed = urlsplit(self.path)
        if parsed.path == "/api/info":
            host = self.headers.get("Host", "")
            hostname = urlsplit("http://" + host).hostname
            if hostname in ("localhost", "127.0.0.1", "::1"):
                host = f"{lan_address()}:{self.server.server_port}"
            scheme = "https" if self.headers.get("X-Forwarded-Proto") == "https" else "http"
            return self.json_response(200, {"baseUrl": f"{scheme}://{host}"})
        match = re.fullmatch(r"/api/rooms/([A-Z0-9]{6})/(snapshot|events)", parsed.path)
        if match:
            room, action = match.groups()
            try:
                snapshot = self.server.store.snapshot(room)
                if action == "snapshot":
                    return self.json_response(200, snapshot)
                after = self.headers.get("Last-Event-ID") or parse_qs(parsed.query).get("after", ["0"])[0]
                try:
                    after = max(0, int(after))
                except ValueError:
                    raise APIError(400, "事件编号无效。")
                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("X-Accel-Buffering", "no")
                self.send_header("Connection", "keep-alive")
                self.end_headers()
                self.wfile.write(b"retry: 2000\n\n")
                self.wfile.flush()
                while True:
                    # Check and wait under the same lock so notifications cannot be lost.
                    with self.server.store.changed:
                        events = self.server.store.events(room, after)
                        if not events:
                            self.server.store.changed.wait(timeout=12)
                            events = self.server.store.events(room, after)
                    if not events:
                        self.wfile.write(b": heartbeat\n\n")
                    for event in events:
                        message = f"id: {event['id']}\nevent: {event['kind']}\ndata: {event['data']}\n\n"
                        self.wfile.write(message.encode())
                        after = event["id"]
                    self.wfile.flush()
            except APIError as error:
                self.json_response(error.status, {"error": error.message})
            except (BrokenPipeError, ConnectionResetError, TimeoutError):
                pass
            return
        if parsed.path.startswith("/api/"):
            return self.json_response(404, {"error": "接口不存在。"})
        if any(part.startswith(".") or part in ("runtime", "tests", "__pycache__")
               for part in unquote(parsed.path).split("/") if part):
            self.send_error(403)
            return
        super().do_GET()

    def list_directory(self, path):
        self.send_error(403)
        return None


def make_server(host, port, database):
    server = WorldServer((host, port), Handler)
    server.store = WorldStore(database)
    return server


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", 5174)))
    parser.add_argument("--database", default=os.environ.get("WORLD_DATABASE", str(ROOT / "runtime" / "factory-world.sqlite3")))
    args = parser.parse_args()
    server = make_server(args.host, args.port, args.database)
    print(f"展示首页：http://localhost:{server.server_port}/homepage.html", flush=True)
    print(f"同一 Wi-Fi 手机入口：http://{lan_address()}:{server.server_port}/join.html", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
