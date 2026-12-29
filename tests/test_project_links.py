"""Verify rendered portfolio links without a browser or external network access."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import unittest

DIST = Path(__file__).resolve().parents[1] / "dist"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.anchors = []
        self.images = []
        self.active_work = None
        self.launches = {}
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "article":
            self.active_work = attrs.get("data-work")
        if tag == "a" and "href" in attrs:
            self.anchors.append(attrs["href"])
            if self.active_work and "launch" in attrs.get("class", "").split():
                self.launches[self.active_work] = attrs
        if tag == "img" and attrs.get("src", "").startswith("/"):
            self.images.append(attrs["src"])

    def handle_endtag(self, tag):
        if tag == "article":
            self.active_work = None


class ProjectLinksTest(unittest.TestCase):
    def test_language_and_full_page_navigation(self):
        for locale in ("ja", "en", "zh"):
            with self.subTest(locale=locale):
                prefix = "/" if locale == "en" else f"/{locale}/"
                page = Page(DIST / prefix.lstrip("/") / "projects/index.html")
                self.assertEqual(next(iter(page.launches)), "physical-ai")
                self.assertEqual(page.launches["physical-ai"]["href"], prefix + "physical-ai/")
                self.assertTrue(set(("tabito-payroll-system", "small-data-building-classification")) <= page.launches.keys())
                linked = ["multilingual-mllm-unlearning", "interview-practice", "open-interview",
                          "irt-etesting-system", "ai-video-workflow", "score-search"]
                if locale != "zh":
                    linked.append("rotterdam-chemo-rfs")
                for slug in linked:
                    attrs = page.launches[slug]
                    self.assertIn("data-astro-reload", attrs, slug)
                    if locale == "en":
                        self.assertIn("ui=en" if slug == "open-interview" else "lang=en", attrs["href"])
                for path in page.images:
                    self.assertTrue((DIST / urlsplit(path).path.lstrip("/")).is_file(), path)

    def test_biostatistics_has_reports_and_translations(self):
        for directory in ("", "ja", "zh"):
            page = Page(DIST / directory / "biostatistics-portfolio/index.html")
            reports = [url for url in page.anchors if url.endswith(".pdf")]
            self.assertEqual(len(set(reports)), 3)
            for path in reports:
                self.assertTrue((DIST / path.lstrip("/")).is_file(), path)
            for prefix in ["/", "/ja/", "/zh/"]:
                self.assertIn(prefix + "biostatistics-portfolio", page.anchors)

    def test_contact_addresses_are_not_in_the_site_template(self):
        for name in ("index.html", "projects/index.html", "cv/index.html", "physical-ai/index.html",
                     "biostatistics-portfolio/index.html"):
            for directory in ("", "ja", "zh"):
                page = Page(DIST / directory / name)
                self.assertFalse(any(href.startswith("mailto:") for href in page.anchors), name)

    def test_error_page_language_switch_returns_home(self):
        anchors = Page(DIST / "404.html").anchors
        for prefix in ["/", "/ja/", "/zh/"]:
            self.assertIn(prefix, anchors)
        self.assertFalse(any(url.endswith("/404") for url in anchors))
