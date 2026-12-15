#!/usr/bin/env bash
# Blender 4.5.17 wrapper for this host (user-space X/EGL libs).
export LD_LIBRARY_PATH="/home/hermes/tools/blender-libs/usr/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
exec /home/hermes/tools/blender/blender "$@"
