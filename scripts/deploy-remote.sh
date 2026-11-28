#!/usr/bin/env bash
set -Eeuo pipefail

archive=${1:?Missing archive}
release=${2:?Missing release ID}
[[ "$release" =~ ^[a-f0-9]{32}$ && "$archive" == "/tmp/cheremisenov-$release.tar.gz" ]] || { echo 'Invalid deployment arguments.' >&2; exit 1; }

base=/var/www/.cheremisenov-deploy
work="$base/$release"
backup="$base/backups/$release"
image=cheremisenov-site-site
old_image=$(docker inspect -f '{{.Image}}' cheremisenov-site)
swapped_home=0
swapped_flute=0
swapped_rainy=0
container_changed=0

rollback() {
  local status=$?
  trap - ERR
  echo "Deployment failed; restoring previous version. Backup: $backup" >&2
  set +e
  if (( swapped_home )); then rm -rf /var/www/cheremisenov-home; mv "$backup/home" /var/www/cheremisenov-home; fi
  if (( swapped_flute )); then rm -rf /var/www/projects/flute-spacemania; mv "$backup/flute" /var/www/projects/flute-spacemania; fi
  if (( swapped_rainy )); then rm -rf /var/www/projects/rainystadium; mv "$backup/rainy" /var/www/projects/rainystadium; fi
  if (( container_changed )); then
    docker tag "$old_image" "$image"
    (cd /opt/cheremisenov-site && docker compose up -d --no-build)
  fi
  exit "$status"
}

mkdir -p "$work/build" "$work/image/html" "$backup"
tar -xzf "$archive" -C "$work/build"
for file in index.html meme/index.html projects/flute-spacemania/index.html projects/rainystadium/index.html; do
  [[ -f "$work/build/$file" ]] || { echo "Build is missing $file" >&2; exit 1; }
done

# Prepare all new files and build the container before changing the live site.
cp -a /var/www/cheremisenov-home "$work/home"
cp -a /var/www/projects/flute-spacemania "$work/flute"
cp -a /var/www/projects/rainystadium "$work/rainy"
install -m 644 "$work/build/index.html" "$work/home/index.html"
cp -a "$work/build/projects/flute-spacemania/." "$work/flute/"
cp -a "$work/build/projects/rainystadium/." "$work/rainy/"
chmod -R u=rwX,go=rX "$work/home" "$work/flute" "$work/rainy"
docker cp cheremisenov-site:/usr/share/nginx/html/. "$work/image/html/"
cp -a "$work/build/." "$work/image/html/"
cp "$work/build/meme/index.html" "$work/image/html/index.html"
chmod -R u=rwX,go=rX "$work/image/html"
cp /opt/cheremisenov-site/nginx.conf "$work/image/nginx.conf"
printf 'FROM nginx:1.27-alpine\nCOPY nginx.conf /etc/nginx/conf.d/default.conf\nCOPY html/ /usr/share/nginx/html/\n' > "$work/image/Dockerfile"
docker build -t "cheremisenov-deploy:$release" "$work/image"

trap rollback ERR
mv /var/www/cheremisenov-home "$backup/home"; swapped_home=1
mv "$work/home" /var/www/cheremisenov-home
mv /var/www/projects/flute-spacemania "$backup/flute"; swapped_flute=1
mv "$work/flute" /var/www/projects/flute-spacemania
mv /var/www/projects/rainystadium "$backup/rainy"; swapped_rainy=1
mv "$work/rainy" /var/www/projects/rainystadium
container_changed=1
docker tag "cheremisenov-deploy:$release" "$image"
(cd /opt/cheremisenov-site && docker compose up -d --no-build)
# Verify the replacement container is running before reporting success.
[[ "$(docker inspect -f '{{.State.Running}}' cheremisenov-site)" == true ]]
trap - ERR
rm -f "$archive"
rm -rf "$work"
echo "Deployment complete. Previous files: $backup; previous container image: $old_image"
