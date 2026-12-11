"""Turn the AutoSEO JSON feed into static blog pages and add them to sitemap.xml."""
import html, json, os, re, urllib.request
from pathlib import Path
from urllib.parse import urlparse

SITE = "https://digitalworldpro.online"
BLOG = Path("blog")
MARK = "<!-- autoseo -->"

CSS = """:root{color-scheme:light dark}
body{font:18px/1.65 system-ui,sans-serif;max-width:68ch;margin:0 auto;padding:24px}
img,video,iframe{max-width:100%;height:auto}table{display:block;overflow-x:auto}
h1{line-height:1.2}li{margin-bottom:8px}"""

def page(title, desc, url, body):
    t, d = html.escape(title), html.escape(desc)
    return f"""<!doctype html>
{MARK}
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t} | DigitalWorldPro</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url}">
<style>{CSS}</style></head><body>
<nav><a href="/">DigitalWorldPro</a> | <a href="/blog/">Blog</a></nav>
<main>{body}</main></body></html>
"""

def slug_for(item):
    path = urlparse(item.get("url") or "").path.rstrip("/")
    last = path.split("/")[-1].removesuffix(".html")
    s = re.sub(r"[^a-z0-9]+", "-", (last or item["title"]).lower()).strip("-")
    return s or "post"

def main():
    req = urllib.request.Request(os.environ["FEED_URL"].strip(), headers={"User-Agent": "Mozilla/5.0 (compatible; blog-sync)", "Accept": "application/feed+json, application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        items = json.load(r).get("items", [])
    if not items:
        print("Feed has no articles yet.")
        return

    index = BLOG / "index.html"
    if index.exists() and MARK not in index.read_text(encoding="utf-8"):
        raise SystemExit("blog/index.html already exists and was not made by this script. Stopping.")
    BLOG.mkdir(exist_ok=True)

    urls, links = [f"{SITE}/blog/"], []
    for item in items:
        slug = slug_for(item)
        url = f"{SITE}/blog/{slug}.html"
        title = item["title"]
        content = item.get("content_html") or f"<p>{html.escape(item.get('content_text', ''))}</p>"
        if "<h1" not in content:
            content = f"<h1>{html.escape(title)}</h1>\n{content}"
        out = BLOG / f"{slug}.html"
        out.write_text(page(title, item.get("summary", ""), url, content), encoding="utf-8")
        urls.append(url)
        links.append(f'<li><a href="{slug}.html">{html.escape(title)}</a></li>')

    index.write_text(page("Blog", "Marketing and website tips for local businesses.",
        f"{SITE}/blog/", "<h1>Blog</h1><ul>" + "".join(links) + "</ul>"), encoding="utf-8")

    sm = Path("sitemap.xml")
    xml = sm.read_text(encoding="utf-8") if sm.exists() else (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n')
    if "</urlset>" not in xml:
        raise SystemExit("sitemap.xml has no </urlset> tag. Pages were not published.")
    new = "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls if f"<loc>{u}</loc>" not in xml)
    sm.write_text(xml.replace("</urlset>", new + "</urlset>"), encoding="utf-8")
    print(f"Wrote {len(items)} article(s).")

if __name__ == "__main__":
    main()
