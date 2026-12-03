#!/bin/sh
set -e

node docker/configure-public-url.mjs
exec serve -s . -l 8080
