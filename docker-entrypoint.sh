#!/bin/sh

cat <<EOF > /usr/share/nginx/html/env-config.js
window.env = {
  SPOTIFY_CLIENT_ID: "$VITE_SPOTIFY_CLIENT_ID",
  REDIRECT_URL: "$VITE_REDIRECT_URL"
};
EOF

exec "$@"
