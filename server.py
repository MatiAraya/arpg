#!/usr/bin/env python3
"""Servidor local del juego: entrega los archivos y guarda la partida en saves/personaje.json."""
import http.server
import json
import threading
import os
import socketserver
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SAVES = os.environ.get("ARPG_SAVES") or os.path.join(ROOT, "saves")
N_SLOTS = 3


def slot_de(path):
    """Ranura pedida en la URL (?slot=0..2); la 0 usa el archivo de siempre."""
    try:
        q = path.split("?", 1)[1]
        for par in q.split("&"):
            if par.startswith("slot="):
                n = int(par[5:])
                if 0 <= n < N_SLOTS:
                    return n
    except Exception:
        pass
    return 0


def archivo(n, bak=False):
    base = "personaje" if n == 0 else "personaje_%d" % n
    return os.path.join(SAVES, base + (".bak.json" if bak else ".json"))
PORT = int(os.environ.get("PORT", "8765"))
MAX_BODY = 1_000_000


class Handler(http.server.SimpleHTTPRequestHandler):
    # Algunos Windows registran los .js como texto y el navegador no los ejecuta como módulos (pantalla negra)
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "application/javascript", ".mjs": "application/javascript", ".json": "application/json"}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _json(self, code, obj):
        data = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/ping":
            return self._json(200, {"ok": True, "slots": N_SLOTS})
        if path == "/api/save":
            try:
                with open(archivo(slot_de(self.path)), "rb") as f:
                    data = f.read()
            except FileNotFoundError:
                return self._json(404, {"error": "sin partida"})
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if path.startswith("/saves") or path.startswith("/.git"):
            return self._json(404, {"error": "no encontrado"})
        return super().do_GET()

    def do_POST(self):
        ruta = self.path.split("?")[0]
        n_slot = slot_de(self.path)
        if ruta == "/api/registro":   # registro de expediciones: una línea JSON por expedición
            try:
                n = int(self.headers.get("Content-Length", "0"))
                if n <= 0 or n > 50_000:
                    return self._json(400, {"error": "tamaño inválido"})
                obj = json.loads(self.rfile.read(n).decode("utf-8"))
                if not isinstance(obj, dict) or not isinstance(obj.get("tramos"), list):
                    return self._json(400, {"error": "registro inválido"})
                obj["ranura"] = n_slot
            except Exception:
                return self._json(400, {"error": "registro inválido"})
            with SAVE_LOCK:
                os.makedirs(SAVES, exist_ok=True)
                with open(os.path.join(SAVES, "registro.jsonl"), "a", encoding="utf-8") as f:
                    f.write(json.dumps(obj, ensure_ascii=False) + "\n")
            return self._json(200, {"ok": True})
        if ruta == "/api/borrar":   # no se borra: el personaje queda como respaldo
            with SAVE_LOCK:
                try:
                    os.replace(archivo(n_slot), archivo(n_slot, True))
                except Exception:
                    pass
            return self._json(200, {"ok": True})
        if ruta != "/api/save":
            return self._json(404, {"error": "no encontrado"})
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if n <= 0 or n > MAX_BODY:
                return self._json(400, {"error": "tamaño inválido"})
            obj = json.loads(self.rfile.read(n).decode("utf-8"))
            if not isinstance(obj, dict) or "nombre" not in obj or "clase" not in obj:
                return self._json(400, {"error": "partida inválida"})
        except Exception:
            return self._json(400, {"error": "partida inválida"})
        with SAVE_LOCK:   # varios guardados seguidos no deben pisarse entre sí
            os.makedirs(SAVES, exist_ok=True)
            # Respaldo del personaje anterior si es otro personaje (por si se crea uno nuevo por error)
            try:
                with open(archivo(n_slot), "r", encoding="utf-8") as f:
                    prev = json.load(f)
                if prev.get("creado") != obj.get("creado"):
                    os.replace(archivo(n_slot), archivo(n_slot, True))
            except Exception:
                pass
            tmp = archivo(n_slot) + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(obj, f, ensure_ascii=False, indent=2)
            os.replace(tmp, archivo(n_slot))
        return self._json(200, {"ok": True})

    def log_message(self, fmt, *args):
        if os.environ.get("ARPG_VERBOSE"):
            super().log_message(fmt, *args)


SAVE_LOCK = threading.Lock()


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    try:
        srv = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"El puerto {PORT} ya está en uso: probablemente el juego ya está abierto.")
        print(f"Abre http://127.0.0.1:{PORT} en el navegador.")
        return
    print(f"Juego en http://127.0.0.1:{PORT}  (cierra esta ventana para detener el servidor)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    sys.exit(main())
