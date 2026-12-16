
#!/usr/bin/env bash

set -euo pipefail

BUCKET="${1:?Release bucket required}"
VERSION="${2:?Artifact version required}"
REGION="${3:?AWS region required}"

APP_DIR="/var/www/facilitycare"
RELEASE_DIR="$APP_DIR/releases/$VERSION"

if [[ ! "$VERSION" =~ ^[a-zA-Z0-9._-]+$ ]]; then
    echo "Invalid version"
    exit 1
fi

TEMP_DIR=$(mktemp -d)

trap 'rm -rf "$TEMP_DIR"' EXIT

mkdir -p "$APP_DIR/releases"

if [ -e "$RELEASE_DIR" ]; then
    echo "Release already exists"
    exit 1
fi

echo "Downloading release artifact"

aws s3 cp \
    "s3://$BUCKET/releases/$VERSION.zip" \
    "$TEMP_DIR/release.zip" \
    --region "$REGION"

unzip -q "$TEMP_DIR/release.zip" \
    -d "$TEMP_DIR/site"

test -f "$TEMP_DIR/site/index.html"

mkdir -p "$RELEASE_DIR"

cp -a "$TEMP_DIR/site/." "$RELEASE_DIR/"

chmod -R a+rX "$RELEASE_DIR"

echo "Preserving previous release"

if [ -L "$APP_DIR/current" ]; then
    OLD_RELEASE=$(readlink -f "$APP_DIR/current")

    ln -sfn "$OLD_RELEASE" "$APP_DIR/previous"
else
    rm -f "$APP_DIR/previous"
fi

echo "Activating new release"

ln -sfn "$RELEASE_DIR" "$APP_DIR/current.next"

mv -Tf "$APP_DIR/current.next" "$APP_DIR/current"

echo "Deployment completed: $VERSION"
