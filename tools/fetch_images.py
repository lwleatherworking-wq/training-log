"""Download the exercise illustrations used by the app into app/src/main/assets/img/.

The illustrations are RepDB's free tier ("Exercise data by RepDB (repdb.co)"), licensed for use
inside applications with attribution. They are fetched at build time and bundled only in the app,
never committed to this repository, because the licence does not allow republishing them as a dataset.
"""
import os, sys, time, urllib.request

BASE = "https://raw.githubusercontent.com/RepDB/exercise-dataset/main/images/flat/"
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, "..", "app", "src", "main", "assets", "img")
os.makedirs(out, exist_ok=True)
names = [n.strip() for n in open(os.path.join(here, "img-files.txt")) if n.strip()]
ok = fail = 0
for n in names:
    dest = os.path.join(out, n)
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        ok += 1
        continue
    for attempt in range(3):
        try:
            with urllib.request.urlopen(BASE + n, timeout=30) as r, open(dest, "wb") as f:
                f.write(r.read())
            ok += 1
            break
        except Exception as e:
            if attempt == 2:
                fail += 1
                print(f"::warning::Could not download {n}: {e}")
            time.sleep(2)
print(f"Illustrations: {ok} ready, {fail} missing (those exercises fall back to drawn figures)")
