#!/usr/bin/env bash
set -Eeuo pipefail

archive=${1:?Missing archive}
release=${2:?Missing release ID}
[[ "$release" =~ ^[a-f0-9]{32}$ && "$archive" == "/tmp/cheremisenov-$release.tar.gz" ]] || { echo 'Invalid deployment arguments.' >&2; exit 1; }

base=${3:?Missing deployment root}
home_path=${4:?Missing home path}
projects_path=${5:?Missing projects path}
compose_path=${6:?Missing compose path}
container=${7:?Missing container name}
image=${8:?Missing image name}
[[ $# -eq 8 ]] || { echo 'Invalid deployment arguments.' >&2; exit 1; }

# Reject non-normalized paths, symlinks and overlapping locations before moves or removals.
for path in "$base" "$home_path" "$projects_path" "$compose_path"; do
  [[ "$path" =~ ^(/[a-zA-Z0-9_.-]+)+$ && "$path" != */./* && "$path" != */../* && "$path" != */. && "$path" != */.. ]] || { echo "Invalid deployment path: $path" >&2; exit 1; }
  [[ "$(realpath -m -- "$path")" == "$path" ]] || { echo "Path contains a symlink: $path" >&2; exit 1; }
done
flute_path="$projects_path/flute-spacemania"
rainy_path="$projects_path/rainystadium"
for path in "$flute_path" "$rainy_path"; do
  [[ "$(realpath -m -- "$path")" == "$path" ]] || { echo "Path contains a symlink: $path" >&2; exit 1; }
done
paths=("$base" "$home_path" "$projects_path" "$compose_path")
for ((i=0; i<${#paths[@]}; i++)); do
  for ((j=i+1; j<${#paths[@]}; j++)); do
    [[ "${paths[i]}" != "${paths[j]}" && "${paths[i]}" != "${paths[j]}/"* && "${paths[j]}" != "${paths[i]}/"* ]] || { echo 'Deployment paths must not overlap.' >&2; exit 1; }
  done
done
[[ "$container" =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]*$ && "$image" =~ ^[a-zA-Z0-9][a-zA-Z0-9_./:-]*$ ]] || { echo 'Invalid container or image name.' >&2; exit 1; }
work="$base/$release"
backup="$base/backups/$release"
for path in "$work" "$base/backups" "$backup"; do
  [[ "$(realpath -m -- "$path")" == "$path" ]] || { echo "Path contains a symlink: $path" >&2; exit 1; }
done
old_image=$(docker inspect -f '{{.Image}}' "$container")
swapped_home=0
swapped_flute=0
swapped_rainy=0
container_changed=0

rollback() {
  local status=$?
  trap - ERR
  echo "Deployment failed; restoring previous version. Backup: $backup" >&2
  set +e
  if (( swapped_home )); then rm -rf -- "$home_path"; mv "$backup/home" "$home_path"; fi
  if (( swapped_flute )); then rm -rf -- "$flute_path"; mv "$backup/flute" "$flute_path"; fi
  if (( swapped_rainy )); then rm -rf -- "$rainy_path"; mv "$backup/rainy" "$rainy_path"; fi
  if (( container_changed )); then
    docker tag "$old_image" "$image"
    (cd "$compose_path" && docker compose up -d --no-build)
  fi
  exit "$status"
}

mkdir -p "$work/build" "$work/image/html" "$backup"
tar -xzf "$archive" -C "$work/build"
for file in index.html meme/index.html projects/flute-spacemania/index.html projects/rainystadium/index.html; do
  [[ -f "$work/build/$file" ]] || { echo "Build is missing $file" >&2; exit 1; }
done

# Prepare all new files and build the container before changing the live site.
cp -a "$home_path" "$work/home"
cp -a "$flute_path" "$work/flute"
cp -a "$rainy_path" "$work/rainy"
install -m 644 "$work/build/index.html" "$work/home/index.html"
cp -a "$work/build/projects/flute-spacemania/." "$work/flute/"
cp -a "$work/build/projects/rainystadium/." "$work/rainy/"
chmod -R u=rwX,go=rX "$work/home" "$work/flute" "$work/rainy"
docker cp "$container":/usr/share/nginx/html/. "$work/image/html/"
cp -a "$work/build/." "$work/image/html/"
cp "$work/build/meme/index.html" "$work/image/html/index.html"
chmod -R u=rwX,go=rX "$work/image/html"
cp "$compose_path/nginx.conf" "$work/image/nginx.conf"
printf 'FROM nginx:1.27-alpine\nCOPY nginx.conf /etc/nginx/conf.d/default.conf\nCOPY html/ /usr/share/nginx/html/\n' > "$work/image/Dockerfile"
docker build -t "cheremisenov-deploy:$release" "$work/image"

trap rollback ERR
mv "$home_path" "$backup/home"; swapped_home=1
mv "$work/home" "$home_path"
mv "$flute_path" "$backup/flute"; swapped_flute=1
mv "$work/flute" "$flute_path"
mv "$rainy_path" "$backup/rainy"; swapped_rainy=1
mv "$work/rainy" "$rainy_path"
container_changed=1
docker tag "cheremisenov-deploy:$release" "$image"
(cd "$compose_path" && docker compose up -d --no-build)
# Verify the replacement container is running before reporting success.
[[ "$(docker inspect -f '{{.State.Running}}' "$container")" == true ]]
trap - ERR
rm -f "$archive"
rm -rf "$work"
echo "Deployment complete. Previous files: $backup; previous container image: $old_image"
