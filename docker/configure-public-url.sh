#!/bin/sh
set -eu

app_dir=$1
path_config=$2

# Prefix the match so a quoted empty string is distinct from a missing setting.
setting=$(sed -nE "s/^[[:space:]]*PUBLIC_URL[[:space:]]*:[[:space:]]*(\"([^\"]*)\"|'([^']*)').*/url=\\2\\3/p" "$app_dir/config.js")
case "$setting" in
    url=*) public_url=${setting#url=} ;;
    *) echo "config.js must define PUBLIC_URL as a quoted string" >&2; exit 1 ;;
esac
public_url=${public_url%/}

if ! printf '%s\n' "$public_url" | grep -Eq '^(https?://([[:alnum:].-]+|\[[[:xdigit:]:.]+\])(:[0-9]+)?)?(/[[:alnum:]_.~!$&()*+,:=@-][[:alnum:]_.~!$&()*+,:=@/-]*)?$'; then
    echo "PUBLIC_URL must be empty, a root-relative path, or an HTTP(S) URL without a query or fragment" >&2
    exit 1
fi

public_path=$public_url
case "$public_url" in
    http://*|https://*)
        authority_and_path=${public_url#*://}
        case "$authority_and_path" in
            */*) public_path=/${authority_and_path#*/} ;;
            *) public_path= ;;
        esac
        ;;
esac

# Strip the prefix only at a path boundary. The named capture is the file path.
: > "$path_config"
if [ -n "$public_path" ]; then
    path_pattern=$(printf '%s\n' "$public_path" | sed 's/[][\.^$*+?(){}|]/\\&/g')
    printf '~^%s$ /;\n~^%s(?<app_path>/.*)$ $app_path;\n' \
        "$path_pattern" "$path_pattern" > "$path_config"
fi

# The mounted config.js is only read. Recreate the container to apply a new URL
# to the original Vite placeholders.
replacement=$(printf '%s\n' "$public_url" | sed 's/[&#\\]/\\&/g')
cd "$app_dir"
find . -type f ! -path './config.js' \
    \( -iname '*.js' -o -iname '*.html' -o -iname '*.css' -o -iname '*.json' \) \
    -exec sh -eu -c '
        replacement=$1
        shift
        for file do
            if grep -Eq "%REPLACE_PUBLIC_URL%|https://REPLACE_PUBLIC_URL" "$file"; then
                sed -i -E "s#%REPLACE_PUBLIC_URL%|https://REPLACE_PUBLIC_URL#$replacement#g" "$file"
            fi
        done
    ' render-public-url "$replacement" {} +
