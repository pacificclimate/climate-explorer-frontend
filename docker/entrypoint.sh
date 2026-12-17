#!/bin/sh
set -eu

sh /usr/local/bin/configure-public-url.sh /app /tmp/pcex-public-path.conf
exec "$@"
