#!/bin/sh
# Deploys this Next.js storefront to Firebase App Hosting.
# Run from Git Bash:  ./firebase_deploy.sh
set -eu
cd "$(dirname "$0")"

project=tathasstu-335a6
backend=abhimantrit
region=us-central1
web_app_id=1:436996184505:web:0e1200dcdd0145bc773e68

fail() {
  echo "$*" >&2
  exit 1
}

[ -f package.json ] || fail "Put this script beside package.json."
[ -f firebase.json ] || fail "firebase.json is missing."
[ -f apphosting.yaml ] || fail "apphosting.yaml is missing."
command -v npm >/dev/null || fail "Install Node.js and npm first."
command -v firebase >/dev/null || fail "Run npm install -g firebase-tools and then firebase login."

if [ ! -d node_modules ]; then
  if [ -f package-lock.json ]; then
    npm ci
  else
    npm install
  fi
fi

echo "Checking the production build locally before uploading..."
npm run build

if firebase apphosting:backends:get "$backend" --project "$project" 2>&1 | grep -qi "not found"; then
  echo "App Hosting backend '$backend' not found. Creating it in $project ($region)..."
  firebase apphosting:backends:create \
    --project "$project" \
    --backend "$backend" \
    --primary-region "$region" \
    --root-dir . \
    --app "$web_app_id" \
    --non-interactive
fi

echo "Deploying to App Hosting backend '$backend'..."
firebase deploy --only apphosting --project "$project" --non-interactive

echo "Deployed. Check the live URL in the Firebase console under App Hosting > $backend."
