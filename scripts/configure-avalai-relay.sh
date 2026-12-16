#!/usr/bin/env bash
set -euo pipefail

server="$1"
domain="$2"
port="$3"
printf -v remote_command 'sudo -n bash -s -- %q %q' "$domain" "$port"

ssh -o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=15 -o IPQoS=none \
    -o StrictHostKeyChecking=yes -o HostKeyAlgorithms=ssh-ed25519 \
    "$server" "$remote_command" <<'REMOTE'
set -euo pipefail

domain="$1"
port="$2"
[[ "$domain" =~ ^[a-z0-9.-]+$ && "$port" =~ ^[0-9]+$ ]]
origin="https://$domain:$port"
site="$(readlink -f "/etc/nginx/sites-enabled/$domain-https")"
relay="/etc/nginx/snippets/karafsak-avalai.conf"
include="    include $relay;"
releases=/var/www/karafs-releases
install -d -m 755 "$releases"

exec 9>"$releases/.deploy.lock"
flock -x 9

stage="$(mktemp -d /etc/nginx/.karafsak-relay.XXXXXXXX)"
rollback=false

restore_config() {
    cp -p -- "$stage/site.before" "$site" || return 1
    if [[ -f "$stage/relay.before" ]]; then
        cp -p -- "$stage/relay.before" "$relay" || return 1
    else
        rm -f -- "$relay" || return 1
    fi
    nginx -t && systemctl reload nginx
}

cleanup() {
    if [[ "$rollback" == true ]] && ! restore_config; then
        printf 'Could not restore Nginx configuration. Backups are in %s\n' "$stage" >&2
        return
    fi
    rm -rf -- "$stage"
}
trap cleanup EXIT

cat > "$stage/relay.next" <<'NGINX'
location /api/avalai/ {
    return 404;
}

location ~ ^/api/avalai/(responses|audio/transcriptions)$ {
    access_log off;
    error_log /var/log/nginx/error.log warn;
    client_max_body_size 9m;

    if ($request_method != POST) { return 405; }
    if ($http_origin != "__KARAFSAK_ORIGIN__") { return 403; }
    if ($args != "") { return 400; }
    if ($http_authorization !~ "^Bearer [!-~]{1,512}$") { return 401; }

    rewrite ^/api/avalai/(responses|audio/transcriptions)$ /v1/$1 break;
    proxy_pass https://api.avalai.ir;
    proxy_http_version 1.1;
    proxy_connect_timeout 10s;
    proxy_read_timeout 60s;
    proxy_send_timeout 60s;
    proxy_next_upstream off;

    proxy_ssl_server_name on;
    proxy_ssl_verify on;
    proxy_ssl_verify_depth 3;
    proxy_ssl_trusted_certificate /etc/ssl/certs/ca-certificates.crt;

    proxy_pass_request_headers off;
    proxy_set_header Host api.avalai.ir;
    proxy_set_header Connection "";
    proxy_set_header Authorization $http_authorization;
    proxy_set_header Content-Type $content_type;
    proxy_set_header Accept application/json;

    proxy_request_buffering off;
    proxy_buffering off;
    proxy_cache off;
    proxy_store off;
    proxy_ignore_headers X-Accel-Redirect;
    proxy_hide_header Access-Control-Allow-Origin;
    proxy_hide_header Set-Cookie;
    proxy_hide_header Cache-Control;
    add_header Cache-Control "no-store" always;
}
NGINX
sed -i "s|__KARAFSAK_ORIGIN__|$origin|" "$stage/relay.next"

cp -p -- "$site" "$stage/site.next"
if ! grep -Fxq "$include" "$site"; then
    awk -v include_line="$include" '
        { print }
        /^[[:space:]]*root[[:space:]]+\/var\/www\/karafs;[[:space:]]*$/ { print include_line; found++ }
        END { if (found != 1) exit 1 }
    ' "$site" > "$stage/site.next"
fi

if ! cmp -s "$stage/site.next" "$site" || ! cmp -s "$stage/relay.next" "$relay"; then
    cp -p -- "$site" "$stage/site.before"
    if [[ -f "$relay" ]]; then cp -p -- "$relay" "$stage/relay.before"; fi
    rollback=true
    mv -Tf -- "$stage/relay.next" "$relay"
    mv -Tf -- "$stage/site.next" "$site"
    nginx -t
    systemctl reload nginx
fi

for route in responses audio/transcriptions; do
    status=000
    for attempt in 1 2 3; do
        status="$(curl -sS --max-time 8 --resolve "$domain:$port:127.0.0.1" \
            -o /dev/null -w '%{http_code}' "$origin/api/avalai/$route")" || status=000
        if [[ "$status" == 405 ]]; then break; fi
        if [[ "$attempt" != 3 ]]; then sleep 1; fi
    done
    if [[ "$status" != 405 ]]; then
        printf 'AvalAI relay route %s returned HTTP %s, expected 405 for GET.\n' "$route" "$status" >&2
        exit 1
    fi
done
rollback=false
printf 'AvalAI relay is active on %s\n' "$origin"
REMOTE
