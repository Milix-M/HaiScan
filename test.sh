#!/bin/bash
set -eu
python3 standalone.py
python3 -m http.server 3017 --bind 127.0.0.1 >/dev/null 2>&1 &
pid=$!
trap 'kill "$pid"' EXIT
node test.cjs
