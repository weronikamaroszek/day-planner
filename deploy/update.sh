#!/bin/sh
# Updates the running app to the newest commit on main.
#
# Installed once on the server, outside the repository and owned by root:
#   sudo install -o root -g root -m 755 deploy/update.sh /usr/local/bin/day-ahead-update
# The GitHub Actions deploy key may run only this script (a forced command in
# ~/.ssh/authorized_keys), so a change to this file in the repository has no
# effect until it is installed again by hand.
set -eu

cd /srv/apps/day-planner
git pull --ff-only
cd deploy
sudo docker compose up -d --build
# Remove the old, now unused app images so the disk does not fill up.
sudo docker image prune -f
