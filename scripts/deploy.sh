#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
dist_dir="$project_dir/dist"
server="ubuntu@185.204.168.42"
domain="safebit.ir"
port=9443
site_url="https://$domain:$port"
ssh_options=(-o BatchMode=yes -o ConnectTimeout=15 -o ServerAliveInterval=15 -o IPQoS=none
    -o StrictHostKeyChecking=yes -o HostKeyAlgorithms=ssh-ed25519)
files=(
    exercise-catalog.js index.html app.js assistant.js styles.css icon.svg app-icon.png meals.webp manifest.webmanifest sw.js food-catalog.json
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
incoming=""
cleanup() {
    rm -rf -- "$work_dir"
    if [[ -n "$incoming" ]]; then
        ssh "${ssh_options[@]}" "$server" "rm -rf -- $incoming" </dev/null >/dev/null 2>&1 || true
    fi
}
trap cleanup EXIT
mkdir "$work_dir/release"
printf '%s\n' "${files[@]}" > "$work_dir/upload.files"
rsync -r --files-from="$work_dir/upload.files" "$dist_dir/" "$work_dir/release/"
(
    cd -- "$work_dir/release"
    shasum -a 256 "${files[@]}"
) > "$work_dir/release/SHA256SUMS"

# Read the displayed version from the snapshot that will be uploaded.
release_version="$(sed -n 's/^const APP_VERSION = "\([^"]*\)";$/\1/p' "$work_dir/release/app.js")"
if [[ -z "$release_version" || "$release_version" == *$'\n'* ]]; then
    printf 'Could not identify a single APP_VERSION in the packaged app.js.\n' >&2
    exit 1
fi

remote_script="$(cat <<'REMOTE'
set -euo pipefail

domain="$1"
port="$2"
incoming="$3"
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
    rm -rf -- "$incoming"
}
trap cleanup EXIT

cat "$incoming"/.upload-part-* | tar -xzf - --no-same-owner --no-same-permissions -C "$incoming"
(
    cd -- "$incoming"
    awk '{print $2}' SHA256SUMS | tar --no-recursion --verbatim-files-from -cf - -T - SHA256SUMS
) | tar -xf - --no-same-owner --no-same-permissions -C "$release"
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

printf 'Publishing version %s to %s…\n' "$release_version" "$server"
bash "$project_dir/scripts/configure-avalai-relay.sh" "$server" "$domain" "$port"
upload_path="$(ssh "${ssh_options[@]}" "$server" 'mktemp -d /tmp/karafsak-release.XXXXXXXX')"
if [[ ! "$upload_path" =~ ^/tmp/karafsak-release\.[[:alnum:]]{8}$ ]]; then
    printf 'Could not create a staging directory on the server.\n' >&2
    exit 1
fi
incoming="$upload_path"
# Use the current release as a base and transfer only files with different checksums.
ssh "${ssh_options[@]}" "$server" \
    "set -e; if [ -d /var/www/karafs ]; then cp -R /var/www/karafs/. $incoming/; fi
     cd $incoming; find . -type f -print0 | xargs -0 -r sha256sum" |
    sed 's|  \./|  |' > "$work_dir/remote.sha256"
awk 'FILENAME == ARGV[1] { existing[$2] = $1; next } existing[$2] != $1 { print $2 }' \
    "$work_dir/remote.sha256" "$work_dir/release/SHA256SUMS" > "$work_dir/changed.files"
if [[ -s "$work_dir/changed.files" ]]; then
    printf '%s\n' SHA256SUMS >> "$work_dir/changed.files"
    COPYFILE_DISABLE=1 tar --no-xattrs -czf "$work_dir/changes.tar.gz" \
        -C "$work_dir/release" -T "$work_dir/changed.files"
    split -b 20000 "$work_dir/changes.tar.gz" "$work_dir/.upload-part-"

    # Upload small, independently retryable parts for links that drop bulk transfers.
    for part in "$work_dir"/.upload-part-*; do
        for attempt in 1 2 3 4; do
            if ssh "${ssh_options[@]}" "$server" "cat > $incoming/${part##*/}" < "$part"; then break; fi
            if [[ "$attempt" == 4 ]]; then exit 1; fi
            sleep 1
        done
    done
    printf -v remote_command 'sudo -n bash -s -- %q %q %q' "$domain" "$port" "$incoming"
    ssh "${ssh_options[@]}" "$server" "$remote_command" <<< "$remote_script"
    incoming=""
else
    printf 'Release files already match version %s.\n' "$release_version"
fi

printf 'Checking %s…\n' "$site_url"
curl -fsS --max-time 90 "$site_url/" -o "$work_dir/index.html"
app_checksum="$(awk '$2 == "app.js" {print $1}' "$work_dir/release/SHA256SUMS")"
curl -fsS --max-time 90 "$site_url/app.js?sha256=$app_checksum" -o "$work_dir/app.js"
grep -E '  (index\.html|app\.js)$' "$work_dir/release/SHA256SUMS" > "$work_dir/public.sha256"
(cd -- "$work_dir" && shasum -a 256 -c public.sha256)
printf 'Published version %s at %s\n' "$release_version" "$site_url"
