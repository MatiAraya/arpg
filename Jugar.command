#!/bin/bash
# Doble clic para jugar: levanta el servidor local y abre el navegador.
cd "$(dirname "$0")"
PY="$(command -v python3 || command -v python)"
if [ -z "$PY" ]; then
  echo "No se encontró Python. Instálalo desde https://www.python.org y vuelve a intentar."
  read -r -p "Pulsa Enter para cerrar..."
  exit 1
fi
(sleep 1; open "http://127.0.0.1:8765") &
echo "Iniciando el juego... (cierra esta ventana para detenerlo)"
"$PY" server.py
