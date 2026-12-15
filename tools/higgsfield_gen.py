#!/usr/bin/env python3
"""Minimal Higgsfield API client for stills/video.

Requires HF_API_KEY_ID and HF_API_KEY_SECRET in env.
Usage:
  python tools/higgsfield_gen.py still "prompt" out/hero.png
  python tools/higgsfield_gen.py seedance "prompt" out/loop.mp4
Docs: https://docs.higgsfield.ai
"""
import json, os, sys, time, urllib.request, urllib.error

BASE = "https://api.higgsfield.ai"
KEY_ID = os.environ.get("HF_API_KEY_ID", "")
KEY_SECRET = os.environ.get("HF_API_KEY_SECRET", "")

def headers():
    if not KEY_ID or not KEY_SECRET:
        sys.exit("set HF_API_KEY_ID and HF_API_KEY_SECRET")
    return {"Authorization": f"Key {KEY_ID}:{KEY_SECRET}", "Content-Type": "application/json"}

def post(path, payload):
    req = urllib.request.Request(BASE + path, data=json.dumps(payload).encode(), headers=headers(), method="POST")
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)

def get(path):
    req = urllib.request.Request(BASE + path, headers=headers())
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)

def wait(rid, timeout=900):
    start = time.time()
    while time.time() - start < timeout:
        d = get(f"/requests/{rid}/status")
        st = d.get("status")
        print("status:", st)
        if st == "completed":
            return d
        if st in ("failed", "nsfw", "canceled"):
            raise SystemExit(json.dumps(d)[:1000])
        time.sleep(4)
    raise SystemExit("timeout")

def download(url, out):
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    urllib.request.urlretrieve(url, out)
    print("saved", out, os.path.getsize(out), "bytes")

def main():
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    kind, prompt, out = sys.argv[1], sys.argv[2], sys.argv[3]
    if kind == "still":
        payload = {"prompt": prompt}
        path = "/higgsfield-ai/soul/v2/standard"
    elif kind == "seedance":
        payload = {"prompt": prompt, "resolution": "1080p", "duration": 5, "aspect_ratio": "16:9"}
        path = "/bytedance/seedance-2.0/text-to-video"
    else:
        sys.exit("kind must be still or seedance")
    d = post(path, payload)
    rid = d.get("request_id") or d.get("id")
    print("request", rid, d.get("status"))
    d = wait(rid)
    items = d.get("images") or []
    if items:
        download(items[0]["url"], out)
    elif d.get("video", {}).get("url"):
        download(d["video"]["url"], out)
    else:
        print(json.dumps(d, ensure_ascii=False)[:2000])

if __name__ == "__main__":
    main()
