#!/bin/sh
set -eu

API_URL_VALUE="${API_URL:-http://localhost:4000/api}"

if [ -f /usr/share/nginx/html/runtime-config.js ]; then
  sed -i "s|__API_URL__|${API_URL_VALUE}|g" /usr/share/nginx/html/runtime-config.js
fi

exec nginx -g 'daemon off;'
