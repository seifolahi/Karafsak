#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
dist_dir="$project_dir/dist"
server="ubuntu@185.204.168.42"
domain="safebit.ir"
port=9443
site_url="https://$domain:$port"
files=(
    exercise-catalog.js index.html app.js styles.css icon.svg app-icon.png meals.webp manifest.webmanifest sw.js food-catalog.json
    fonts/iran-yekan/IRANYekanWebRegular.woff2
    fonts/iran-yekan/IRANYekanWebMedium.woff2
    fonts/iran-yekan/IRANYekanWebBold.woff2
    fonts/iran-yekan/IRANYekanWebExtraBold.woff2
    fonts/iran-yekan/LICENSE
)

for file in "${files[@]}"; do
    if [[ ! -s "$dist_dir/$file" || -L "$dist_dir/$file" ]]; then
        printf 'Missing or invalid release file: %s\n' "$dist_dir/$file" >&2
        exit 1
    fi
done

work_dir="$(mktemp -d)"
trap 'rm -rf -- "$work_dir"' EXIT
(
    cd -- "$dist_dir"
    shasum -a 256 "${files[@]}"
) > "$work_dir/SHA256SUMS"
COPYFILE_DISABLE=1 tar --no-xattrs -czf "$work_dir/release.tar.gz" \
    -C "$dist_dir" "${files[@]}" -C "$work_dir" SHA256SUMS

remote_script="$(cat <<'REMOTE'
set -euo pipefail

domain="$1"
port="$2"
web_root=/var/www/karafs
releases=/var/www/karafs-releases
install -d -m 755 "$releases"

exec 9>"$releases/.deploy.lock"
flock -x 9

release="$(mktemp -d "$releases/release.XXXXXXXX")"
next_link="$release.next"
previous=""
published=false
success=false

cleanup() {
    if [[ "$success" == false ]]; then
        if [[ "$published" == true ]]; then
            if [[ -d "$previous" && ! -L "$previous" ]]; then
                ln -sfn -- "$previous" "$next_link"
                mv -Tf -- "$next_link" "$web_root"
            else
                rm -f -- "$web_root"
            fi
        elif [[ -n "$previous" && ! -e "$web_root" ]]; then
            mv -T -- "$previous" "$web_root"
        fi
        rm -rf -- "$release"
    fi
    rm -f -- "$next_link"
}
trap cleanup EXIT

tar -xzf - --no-same-owner --no-same-permissions -C "$release"
(cd -- "$release" && sha256sum --strict -c SHA256SUMS)
rm -- "$release/SHA256SUMS"
find "$release" -type d -exec chmod 755 {} +
find "$release" -type f -exec chmod 644 {} +

ln -s -- "$release" "$next_link"
if [[ -L "$web_root" ]]; then
    previous="$(readlink -f -- "$web_root")"
elif [[ -d "$web_root" ]]; then
    previous="$release.previous"
    mv -T -- "$web_root" "$previous"
fi
mv -Tf -- "$next_link" "$web_root"
published=true

curl -fsS --max-time 20 --resolve "$domain:$port:127.0.0.1" \
    "https://$domain:$port/" | cmp "$release/index.html" -
success=true

# Keep one previous release for rollback and remove older releases.
for old_release in "$releases"/release.*; do
    if [[ -d "$old_release" && "$old_release" != "$release" && "$old_release" != "$previous" ]]; then
        rm -rf -- "$old_release"
    fi
done
REMOTE
)"

printf 'Publishing to %s…\n' "$server"
printf -v remote_command 'sudo -n bash -c %q deploy %q %q' "$remote_script" "$domain" "$port"
ssh -o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=15 \
    "$server" "$remote_command" < "$work_dir/release.tar.gz"

printf 'Checking %s…\n' "$site_url"
curl -fsS --max-time 90 "$site_url/" -o "$work_dir/index.html"
grep '  index.html$' "$work_dir/SHA256SUMS" > "$work_dir/index.sha256"
(cd -- "$work_dir" && shasum -a 256 -c index.sha256)
printf 'Published %s\n' "$site_url"
