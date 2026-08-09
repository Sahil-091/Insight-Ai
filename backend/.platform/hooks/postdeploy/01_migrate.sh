#!/bin/bash
# Runs Alembic migrations after each deploy. EB Python (AL2023) platform
# creates a venv under /var/app/venv/*, and the app code lands in
# /var/app/current.
set -e
source /var/app/venv/*/bin/activate
cd /var/app/current
alembic upgrade head
