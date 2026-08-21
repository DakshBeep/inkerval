#!/usr/bin/env python3
"""Inkerval SEO page generator.

Reads bank.json (dumped from the app's content bank) and emits static practice
pages into the site. Public policy: basic-level problems only, capped per page;
standard and challenge problems stay app-only.
"""
import json, subprocess, html, os, re, sys, datetime

GEN = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(GEN)
TODAY = "2026-08-20"
PER_PAGE = 12

COURSES = {
    "probability-1": {
        "slug": "probability",
        "name": "Probability",
        "h1": "Probability Practice Problems",
        "title": "Probability Practice Problems with Answers",
        "desc": "Free probability practice problems with worked answers: counting, conditional probability, Bayes, random variables, distributions and more. Solve them by hand.",
        "intro": "Every problem below is from the Inkerval bank: written for handwritten practice, independently verified, with a worked answer you reveal when you are done. Pick a topic and start solving.",
    },
    "diffeq-1": {
        "slug": "differential-equations",
        "name": "Differential Equations",
        "h1": "Differential Equations Practice Problems",
        "title": "Differential Equations Practice Problems with Answers",
        "desc": "Free differential equations practice problems with worked answers: separable, linear, exact, second order, Laplace transforms and systems. Solve them by hand.",
        "intro": "Every problem below is from the Inkerval bank: written for handwritten practice, independently verified, with a worked answer you reveal when you are done. Pick a topic and start solving.",
    },
}

def load():
    return json.load(open(f"{GEN}/bank.json"))

def katex_batch(items):
    """items: [(id, latex, display)] -> {id: html or None}"""
    payload = [{"id": i, "latex": l, "display": d} for i, l, d in items]
    p = subprocess.run(["node", f"{GEN}/render.js"], input=json.dumps(payload),
                       capture_output=True, text=True)
    if p.stderr.strip():
        print(p.stderr.strip(), file=sys.stderr)
    return json.loads(p.stdout)

def esc(s):
    return html.escape(s, quote=False)

def sketch_blocks(sketch, rendered, pid):
    """Sketch lines: '$$'-prefixed lines are display math, rest prose."""
    out = []
    for n, line in enumerate(x for x in sketch.split("\n") if x.strip()):
        line = line.strip()
        if line.startswith("$$"):
            h = rendered.get(f"{pid}#s{n}")
            out.append(f'<div class="math-block">{h}</div>' if h
                       else f'<pre class="math-block">{esc(line[2:].strip())}</pre>')
        else:
            out.append(f"<p>{esc(line)}</p>")
    return "\n".join(out)

LEVEL_NAME = {1: "Basic", 2: "Standard", 3: "Challenge"}

def page_shell(title, desc, canonical, body, extra_head=""):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | Inkerval</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{canonical}">
<link rel="stylesheet" href="/assets/katex.min.css">
<link rel="stylesheet" href="/assets/practice.css">
{extra_head}
</head>
<body>
  <header class="wrap">
    <div class="bar">
      <a class="wordmark" href="/">Inkerval</a>
      <nav>
        <a href="/probability/">Probability</a>
        <a href="/differential-equations/">Differential equations</a>
      </nav>
    </div>
  </header>
  <main class="wrap">
{body}
  </main>
  <footer>
    <div class="wrap">
      <div class="cols">
        <div><strong class="inkline">Support</strong><br>
          <a href="mailto:daksh@khannasllc.com">daksh@khannasllc.com</a></div>
        <div><a href="/privacy.html">Privacy policy</a></div>
      </div>
      <p class="legal">© 2026 Khanna's LLC. All rights reserved.</p>
    </div>
  </footer>
</body>
</html>
"""

WAITLIST = """<div class="cta">
  <p class="cta-line">Want these problems to schedule themselves? Inkerval brings handwritten
  practice and spaced repetition together on iPad.</p>
  <div class="waitlist">
    <form data-waitlist>
      <input type="email" name="email" required placeholder="you@university.edu" aria-label="Email address">
      <button type="submit">Join the waitlist</button>
    </form>
    <p class="note">Be first in when the doors open. No spam, ever.</p>
  </div>
</div>
<script src="/assets/waitlist.js?v=3" defer></script>"""

def quiz_jsonld(name, url, problems):
    qs = []
    for p in problems:
        qs.append({
            "@type": "Question",
            "eduQuestionType": "Flashcard",
            "text": p["statement"],
            "acceptedAnswer": {"@type": "Answer", "text": p["answer"]},
        })
    data = {
        "@context": "https://schema.org", "@type": "Quiz",
        "name": name, "url": url,
        "educationalAlignment": [{
            "@type": "AlignmentObject", "alignmentType": "educationalSubject",
            "targetName": "Mathematics"}],
        "hasPart": qs,
        "publisher": {"@type": "Organization", "name": "Khanna's LLC"},
    }
    return ('<script type="application/ld+json">'
            + json.dumps(data, ensure_ascii=False) + "</script>")

def topic_page(topic, probs, rendered, course, siblings):
    slug = f"{topic['id']}-practice-problems"
    url = f"https://inkerval.com/{course['slug']}/{slug}/"
    h1 = f"{topic['name']} practice problems"
    title = f"{topic['name']} Practice Problems with Answers"
    desc = (f"{len(probs)} free {topic['name'].lower()} practice problems with worked, "
            f"verified answers. Solve them by hand, then reveal the solution.")
    rows = []
    for i, p in enumerate(probs, 1):
        ans = rendered.get(f"{p['id']}#a")
        ans_html = ans or f"<code>{esc(p['answerLatex'])}</code>"
        rows.append(f"""<article class="problem" id="{p['id']}">
  <div class="phead"><span class="pnum">{i}.</span>
    <span class="chip">{LEVEL_NAME.get(p['level'], 'Basic')}</span></div>
  <p class="statement">{esc(p['statement'])}</p>
  <details><summary>Show answer</summary>
    <div class="answer"><p class="final">Answer: <span class="ansmath">{ans_html}</span></p>
{sketch_blocks(p['sketch'], rendered, p['id'])}
    </div></details>
</article>""")
    others = "\n".join(
        f'<li><a href="/{course["slug"]}/{t["id"]}-practice-problems/">{esc(t["name"])} practice problems</a></li>'
        for t in siblings if t["id"] != topic["id"])
    body = f"""<nav class="crumbs"><a href="/{course['slug']}/">{course['name']}</a> / {esc(topic['name'])}</nav>
<h1>{esc(h1)}</h1>
<p class="lede">{esc(topic['orientation'])}</p>
<p class="meta">{len(probs)} problems, each with a worked answer. Verified by an independent second solve.
Work them on paper, in order; difficulty ramps gently.</p>
<div class="problems">
{chr(10).join(rows)}
</div>
{WAITLIST}
<section class="more">
  <h2>More {course['name'].lower()} practice</h2>
  <ul class="linklist">
{others}
  </ul>
</section>"""
    return (f"{course['slug']}/{slug}/index.html",
            page_shell(title, desc, url, body, quiz_jsonld(title, url, probs)))

def hub_page(course, topics, counts):
    url = f"https://inkerval.com/{course['slug']}/"
    lis = "\n".join(
        f'<li><a href="/{course["slug"]}/{t["id"]}-practice-problems/">{esc(t["name"])} practice problems</a>'
        f'<span class="count">{counts[t["id"]]} problems</span></li>'
        for t in topics)
    body = f"""<h1>{esc(course['h1'])}</h1>
<p class="lede">{esc(course['intro'])}</p>
<ul class="hublist">
{lis}
</ul>
{WAITLIST}"""
    return (f"{course['slug']}/index.html",
            page_shell(course["title"], course["desc"], url, body))

def main():
    bank = load()
    topics = {t["id"]: t for t in bank["topics"]}
    by_topic = {}
    for p in bank["problems"]:
        if p["level"] == 1:  # public pages show Basic only; the rest is app-only
            by_topic.setdefault(p["topicID"], []).append(p)
    for v in by_topic.values():
        v.sort(key=lambda p: [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", p["id"])])

    pages, urls = [], []
    for cid, course in COURSES.items():
        course_topics = [t for t in bank["topics"] if t["courseID"] == cid]
        counts = {}
        for t in course_topics:
            probs = by_topic.get(t["id"], [])[:PER_PAGE]
            counts[t["id"]] = len(probs)
            if not probs:
                continue
            math_items = []
            for p in probs:
                math_items.append((f"{p['id']}#a", p["answerLatex"], False))
                for n, line in enumerate(x for x in p["sketch"].split("\n") if x.strip()):
                    line = line.strip()
                    if line.startswith("$$"):
                        math_items.append((f"{p['id']}#s{n}", line[2:].strip(), True))
            rendered = katex_batch(math_items)
            path, html_out = topic_page(t, probs, rendered, course, course_topics)
            pages.append((path, html_out))
            urls.append(f"https://inkerval.com/{course['slug']}/{t['id']}-practice-problems/")
        path, html_out = hub_page(course, course_topics, counts)
        pages.append((path, html_out))
        urls.append(f"https://inkerval.com/{course['slug']}/")

    for path, content in pages:
        full = os.path.join(SITE, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        open(full, "w").write(content)

    entries = [("https://inkerval.com/", "1.0"), ("https://inkerval.com/privacy.html", "0.3")]
    entries += [(u, "0.8") for u in sorted(urls)]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, pr in entries:
        sm.append(f"  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>")
    sm.append("</urlset>")
    open(os.path.join(SITE, "sitemap.xml"), "w").write("\n".join(sm) + "\n")
    print(f"pages written: {len(pages)}; sitemap urls: {len(entries)}")

if __name__ == "__main__":
    main()
