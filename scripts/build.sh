#!/bin/sh
set -eu

printf '%s\n' "[INFO] Building lzvoxd-frontend..."
pnpm run build
printf '%s\n' "[INFO] Build succeeded."
