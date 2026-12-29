#!/usr/bin/env python3
"""Creates the clean-address folders for Ember & Olive (about-us/, menu/, events/ ...).
Each folder holds a copy of index.html with <base href="../"> so the page opens straight at that section.
Run again after you change index.html:  python3 tools/build-ember-pages.py"""
import os, re
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
src = open(os.path.join(root, "index.html"), encoding="utf8").read()
FOLDERS = ["menu", "about-us", "at-a-glance", "the-bar", "experience", "signature-dishes", "events", "gallery", "reviews", "questions", "reserve", "visit"]
for f in FOLDERS:
    html = src.replace("<head>", '<head>\n  <base href="../" />', 1)
    os.makedirs(os.path.join(root, f), exist_ok=True)
    open(os.path.join(root, f, "index.html"), "w", encoding="utf8").write(html)
open(os.path.join(root, "404.html"), "w", encoding="utf8").write(
    '<!doctype html><meta charset="utf-8"><title>Page not found</title><meta name="robots" content="noindex">'
    '<script>location.replace(location.pathname.split("/").slice(0,2).join("/")+"/");</script>'
    '<p>Page not found. <a href="./">Go to the home page</a>.</p>')
open(os.path.join(root, ".nojekyll"), "w").write("")
print("wrote", len(FOLDERS), "folders")
