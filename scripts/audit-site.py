#!/usr/bin/env python3
"""Audit the static site without fetching external URLs."""

from __future__ import annotations

import json
import re
import sys
from collections import Counter, defaultdict
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1]
CANONICAL_ORIGIN = "https://www.mccsgrowingmedia.com"
INDEXNOW_KEY = "9876baf78823107e0a1099d058acb1d1"
SKIP_DIRS = {".git", ".lighthouseci", "node_modules", "outputs", "tmp"}
SKIP_PAGES = {"admin.html", "privacy.html", "terms.html"}
PRIORITY_PAGES = {
    "index.html",
    "products/index.html",
    "sample-shipping/index.html",
    "private-label/index.html",
    "contact/index.html",
    "insights/index.html",
    "about/index.html",
}
PRODUCT_CATALOG_PAGES = {
    "products/index.html",
    "cn/products/index.html",
    "es/products/index.html",
    "ar/products/index.html",
}
CATALOG_PAGE_CONFIG = {
    "products/index.html": ("en", "/products/"),
    "cn/products/index.html": ("zh-CN", "/cn/products/"),
    "es/products/index.html": ("es", "/es/products/"),
    "ar/products/index.html": ("ar", "/ar/products/"),
}
APPLICATION_LABELS = {
    "zh-CN": {
        "Seedling": "育苗", "Orchid": "兰花", "Tissue Culture": "组培",
        "Hydroponic": "水培", "Succulent": "多肉", "Staghorn Fern": "鹿角蕨",
        "Epiphyte": "附生植物", "Cuttings": "扦插",
    },
    "es": {
        "Seedling": "Plántulas", "Orchid": "Orquídeas", "Tissue Culture": "Cultivo de tejidos",
        "Hydroponic": "Hidroponía", "Succulent": "Suculentas",
        "Staghorn Fern": "Helecho cuerno de alce", "Epiphyte": "Epífitas", "Cuttings": "Esquejes",
    },
    "ar": {
        "Seedling": "الشتلات", "Orchid": "الأوركيد", "Tissue Culture": "زراعة الأنسجة",
        "Hydroponic": "الزراعة المائية", "Succulent": "العصاريات",
        "Staghorn Fern": "سرخس قرن الأيل", "Epiphyte": "النباتات الهوائية", "Cuttings": "العُقل",
    },
}
UNAVAILABLE_LABELS = {
    "en": "Confirm by sample and current project documents",
    "zh-CN": "以样品和当前项目资料为准",
    "es": "Confirmar con muestra y documentos actuales del proyecto",
    "ar": "يُؤكد بالعينة ووثائق المشروع الحالية",
}
EVIDENCE_ANCHORS = [
    {
        "@type": "ScholarlyArticle",
        "name": "From Coconut Waste to Circular Plant Factories with Artificial Light",
        "identifier": "https://doi.org/10.3390/agronomy15081929",
        "url": "https://doi.org/10.3390/agronomy15081929",
        "description": "MCCS material-system research under the stated lettuce and pak choi PFAL test conditions; not a model-by-model performance guarantee.",
    },
    {
        "@type": "ScholarlyArticle",
        "name": "Physico-chemical and chemical properties of coconut coir dusts for use as a peat substitute",
        "identifier": "https://doi.org/10.1016/S0960-8524(01)00189-4",
        "url": "https://doi.org/10.1016/S0960-8524(01)00189-4",
        "description": "External research documenting variability in coir physical and chemical properties and the need for source- and batch-specific verification.",
    },
    {
        "@type": "ScholarlyArticle",
        "name": "Achieving environmentally sustainable growing media for soilless plant cultivation systems",
        "identifier": "https://doi.org/10.1016/j.scienta.2016.09.030",
        "url": "https://doi.org/10.1016/j.scienta.2016.09.030",
        "description": "External review covering growing-media selection, characterization and practical validation for soilless cultivation.",
    },
]
INVALID_ORGANIZATION_ADDRESS = re.compile(r'"streetAddress"\s*:\s*"Huadu District"')
APPROVED_ORGANIZATION_DESCRIPTION = (
    "MCCS Growing Media is an export-facing B2B brand operated by "
    "Guangzhou Chengfeng Trading Co., Ltd."
)


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.lang = ""
        self.title_parts: list[str] = []
        self.in_title = False
        self.h1_count = 0
        self.heading_levels: list[int] = []
        self.meta: list[dict[str, str | None]] = []
        self.canonicals: list[str] = []
        self.alternates: list[dict[str, str | None]] = []
        self.links: list[str] = []
        self.images: list[dict[str, str | None]] = []
        self.json_ld: list[str] = []
        self.in_json_ld = False
        self.json_parts: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        values = dict(attrs)
        if tag == "html":
            self.lang = values.get("lang", "") or ""
        elif tag == "title":
            self.in_title = True
        elif re.fullmatch(r"h[1-6]", tag):
            level = int(tag[1])
            self.heading_levels.append(level)
            if level == 1:
                self.h1_count += 1
        elif tag == "meta":
            self.meta.append(values)
        elif tag == "link" and values.get("rel") == "canonical":
            self.canonicals.append(values.get("href", "") or "")
        elif tag == "link" and values.get("rel") == "alternate" and values.get("hreflang"):
            self.alternates.append(values)
        elif tag == "a" and values.get("href"):
            self.links.append(values["href"])
        elif tag == "img":
            self.images.append(values)
        elif tag == "script" and values.get("type") == "application/ld+json":
            self.in_json_ld = True
            self.json_parts = []

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self.in_title = False
        elif tag == "script" and self.in_json_ld:
            self.json_ld.append("".join(self.json_parts))
            self.in_json_ld = False

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_parts.append(data)
        if self.in_json_ld:
            self.json_parts.append(data)


def is_skipped(path: Path) -> bool:
    relative = path.relative_to(ROOT)
    return path.name in SKIP_PAGES or any(part in SKIP_DIRS for part in relative.parts)


def local_target(page: Path, value: str) -> Path | None:
    if value.startswith(("#", "mailto:", "tel:", "javascript:", "data:", "//")):
        return None
    parsed = urlsplit(value)
    if parsed.scheme in {"http", "https"}:
        return None
    clean_path = unquote(parsed.path)
    if not clean_path:
        return None
    target = ROOT / clean_path.lstrip("/") if clean_path.startswith("/") else page.parent / clean_path
    target = target.resolve()
    if clean_path.endswith("/"):
        target /= "index.html"
    elif not target.suffix and not target.exists():
        target /= "index.html"
    return target


def add_issue(issues, level: str, page: str, message: str) -> None:
    issues.append((level, page, message))


def localized_product_name(product: dict, language: str, chinese_names: dict) -> str:
    if language == "zh-CN":
        return str(chinese_names.get(product["model"], [product["name_en"]])[0])
    return str(product["name_en"])


def localized_applications(product: dict, language: str) -> str:
    labels = APPLICATION_LABELS.get(language, {})
    return " / ".join(labels.get(tag, tag) for tag in product.get("applicationTags", []))


def expected_catalog_rows(products: list[dict], language: str, chinese_names: dict) -> str:
    rows = []
    for product in products:
        cells = [
            f"<strong>{escape(str(product['model']))}</strong>",
            escape(localized_product_name(product, language, chinese_names)),
            escape(str(product.get("size") or "-")),
            escape(str(product.get("trayFit") or UNAVAILABLE_LABELS[language])),
            escape(localized_applications(product, language) or "-"),
        ]
        if language == "en":
            cells.extend([
                "Batch/project specific; request current evidence.",
                f"{escape(str(product.get('cartonQty') or '-'))}<br><small>"
                f"{escape(str(product.get('moq') or '-'))}</small>",
            ])
        rows.append("<tr>" + "".join(f"<td>{cell}</td>" for cell in cells) + "</tr>")
    return "".join(rows)


def expected_item_list(products: list[dict], language: str, origin_path: str, chinese_names: dict) -> list[dict]:
    elements = []
    for index, product in enumerate(products, start=1):
        url = f"{CANONICAL_ORIGIN}{origin_path}#{product['slug']}"
        name = f"{product['model']} {localized_product_name(product, language, chinese_names)}"
        elements.append({
            "@type": "ListItem",
            "position": index,
            "name": name,
            "description": f"{product['size']}. {localized_applications(product, language)}.",
            "item": {
                "@type": "Thing",
                "@id": f"{url}-model",
                "name": name,
                "identifier": product["model"],
                "url": url,
                "image": f"{CANONICAL_ORIGIN}/{product['image']}",
                "description": product.get("description") or product.get("desc"),
            },
        })
    return elements


def main() -> int:
    pages = sorted(path for path in ROOT.rglob("*.html") if not is_skipped(path))
    issues: list[tuple[str, str, str]] = []
    titles: dict[str, list[str]] = defaultdict(list)
    canonicals: dict[str, list[str]] = defaultdict(list)
    catalog_model_entities = 0
    products = json.loads((ROOT / "data" / "products.json").read_text(encoding="utf-8"))
    chinese_source = (ROOT / "assets" / "products-cn.js").read_text(encoding="utf-8")
    chinese_match = re.search(r"const productCn = (\{[\s\S]*?\n\});", chinese_source)
    chinese_names = json.loads(chinese_match.group(1)) if chinese_match else {}
    noindex_urls: set[str] = set()
    for page in pages:
        page_html = page.read_text(encoding="utf-8")
        if re.search(r'<meta\b[^>]*\bcontent=["\'][^"\']*noindex', page_html, re.IGNORECASE):
            relative_page = page.relative_to(ROOT).as_posix()
            route = "/" if relative_page == "index.html" else f"/{relative_page}"
            if route.endswith("/index.html"):
                route = route.removesuffix("index.html")
            noindex_urls.add(f"{CANONICAL_ORIGIN}{route}")

    key_path = ROOT / f"{INDEXNOW_KEY}.txt"
    if not key_path.exists() or key_path.read_text(encoding="utf-8").strip() != INDEXNOW_KEY:
        add_issue(issues, "ERROR", key_path.name, "IndexNow key file is missing or invalid")

    for path in pages:
        relative = path.relative_to(ROOT).as_posix()
        parser = PageParser()
        try:
            html = path.read_text(encoding="utf-8")
            parser.feed(html)
        except Exception as exc:
            add_issue(issues, "ERROR", relative, f"HTML parse failed: {exc}")
            continue

        if relative in PRODUCT_CATALOG_PAGES:
            row_start = "<!-- GENERATED PRODUCT ROWS START -->"
            row_end = "<!-- GENERATED PRODUCT ROWS END -->"
            if row_start not in html or row_end not in html:
                add_issue(issues, "ERROR", relative, "Missing generated static product rows")
            else:
                static_rows = html.split(row_start, 1)[1].split(row_end, 1)[0]
                language, _ = CATALOG_PAGE_CONFIG[relative]
                expected_rows = expected_catalog_rows(products, language, chinese_names)
                if static_rows != expected_rows:
                    add_issue(
                        issues,
                        "ERROR",
                        relative,
                        "Static product rows do not exactly match data/products.json",
                    )

        if INVALID_ORGANIZATION_ADDRESS.search(html):
            add_issue(
                issues,
                "ERROR",
                relative,
                "Huadu District must not be used as a schema streetAddress",
            )
        if '"@type":"Organization"' in html and relative not in {"cn/use-guide/index.html"}:
            if APPROVED_ORGANIZATION_DESCRIPTION not in html:
                add_issue(
                    issues,
                    "ERROR",
                    relative,
                    "Organization schema is missing the approved operator relationship",
                )
            for required_signal in ('"contactPoint"', '"areaServed"', '"knowsAbout"', '"hasOfferCatalog"'):
                if required_signal not in html:
                    add_issue(
                        issues,
                        "ERROR",
                        relative,
                        f"Organization schema is missing {required_signal}",
                    )

        if '/assets/ai-referral-tracking.js' not in html:
            add_issue(issues, "ERROR", relative, "Missing AI referral session tracking")
        if "googletagmanager.com/gtag/js" in html and 'id="mccs-consent-default"' not in html:
            add_issue(issues, "ERROR", relative, "Google Analytics loads without a default consent state")
        if re.search(r'name=["\']whatsapp["\'][^>]*\brequired\b', html, re.IGNORECASE):
            add_issue(issues, "ERROR", relative, "WhatsApp must remain optional on buyer inquiry forms")
        for prohibited in (
            "used across ZY formats",
            "compare ZY dimensions",
            "plugs cónicos ZY",
            "سدادات ZY",
            "30% ahorro de agua",
            "30% مقارنة بالركائز السائبة",
        ):
            if prohibited.lower() in html.lower():
                add_issue(issues, "ERROR", relative, f"Prohibited or retired buyer-facing claim: {prohibited}")

        title = "".join(parser.title_parts).strip()
        descriptions = [
            str(meta.get("content") or "").strip()
            for meta in parser.meta
            if str(meta.get("name") or "").lower() == "description"
        ]
        robots = " ".join(
            str(meta.get("content") or "").lower()
            for meta in parser.meta
            if str(meta.get("name") or "").lower() == "robots"
        )
        noindex = "noindex" in robots

        if noindex and parser.alternates:
            add_issue(issues, "ERROR", relative, "Noindex page must not publish hreflang alternates")
        for alternate in parser.alternates:
            href = str(alternate.get("href") or "").split("#", 1)[0]
            if href in noindex_urls:
                add_issue(issues, "ERROR", relative, f"Hreflang points to noindex page: {href}")

        if not title:
            add_issue(issues, "ERROR", relative, "Missing title")
        if len(descriptions) != 1 or not descriptions[0]:
            add_issue(issues, "ERROR", relative, f"Expected one meta description, found {len(descriptions)}")
        if parser.h1_count != 1:
            add_issue(issues, "ERROR", relative, f"Expected one H1, found {parser.h1_count}")
        for previous, current in zip(parser.heading_levels, parser.heading_levels[1:]):
            if current > previous + 1:
                add_issue(
                    issues,
                    "ERROR",
                    relative,
                    f"Heading hierarchy skips from H{previous} to H{current}",
                )
        if len(parser.canonicals) != 1:
            add_issue(issues, "ERROR", relative, f"Expected one canonical, found {len(parser.canonicals)}")
        elif not parser.canonicals[0].startswith(CANONICAL_ORIGIN):
            add_issue(issues, "ERROR", relative, f"Canonical must use {CANONICAL_ORIGIN}")
        if not parser.lang:
            add_issue(issues, "ERROR", relative, "Missing html lang")

        if title:
            titles[title].append(relative)
        if parser.canonicals and not noindex:
            canonicals[parser.canonicals[0]].append(relative)

        for image in parser.images:
            source = str(image.get("src") or "")
            if "alt" not in image:
                add_issue(issues, "WARN", relative, f"Image missing alt: {source or '[inline]'}")
            if source and not source.startswith(("http://", "https://", "data:")):
                if not image.get("width") or not image.get("height"):
                    add_issue(issues, "ERROR", relative, f"Local image missing intrinsic dimensions: {source}")
                if image.get("loading") not in {"lazy", "eager"}:
                    add_issue(issues, "ERROR", relative, f"Local image missing loading priority: {source}")
            target = local_target(path, source)
            if target is not None and not target.exists():
                add_issue(issues, "ERROR", relative, f"Missing image: {source}")

        for href in parser.links:
            if href.startswith("/contact/?"):
                add_issue(
                    issues,
                    "ERROR",
                    relative,
                    f"Contact CTA must use the canonical path without query parameters: {href}",
                )
            target = local_target(path, href)
            if target is not None and not target.exists():
                add_issue(issues, "ERROR", relative, f"Broken internal link: {href}")

        catalog_item_list_found = False
        for raw_json in parser.json_ld:
            try:
                entity = json.loads(raw_json)
            except json.JSONDecodeError as exc:
                add_issue(issues, "ERROR", relative, f"JSON-LD parse failed: {exc}")
                continue
            roots = entity if isinstance(entity, list) else [entity]
            for root in roots:
                if not isinstance(root, dict):
                    continue
                if root.get("@type") and not root.get("@context"):
                    add_issue(issues, "ERROR", relative, f"JSON-LD {root.get('@type')} missing @context")
                if relative in PRODUCT_CATALOG_PAGES and root.get("@type") == "ItemList":
                    catalog_item_list_found = True
                    elements = root.get("itemListElement", [])
                    language, origin_path = CATALOG_PAGE_CONFIG[relative]
                    expected_elements = expected_item_list(products, language, origin_path, chinese_names)
                    if root.get("numberOfItems") != len(products) or elements != expected_elements:
                        add_issue(
                            issues,
                            "ERROR",
                            relative,
                            "Product ItemList fields do not exactly match data/products.json",
                        )
                    catalog_model_entities += sum(
                        1 for element in elements
                        if isinstance(element, dict)
                        and isinstance(element.get("item"), dict)
                        and element["item"].get("@type") == "Thing"
                    )
        if relative in PRODUCT_CATALOG_PAGES and not catalog_item_list_found:
            add_issue(issues, "ERROR", relative, "Missing product ItemList JSON-LD")

    for title, matches in titles.items():
        if len(matches) > 1:
            add_issue(issues, "WARN", " | ".join(matches), f"Duplicate title: {title}")
    for canonical, matches in canonicals.items():
        if len(matches) > 1:
            add_issue(issues, "ERROR", " | ".join(matches), f"Duplicate indexable canonical: {canonical}")

    sitemap_path = ROOT / "sitemap.xml"
    try:
        sitemap_root = ElementTree.parse(sitemap_path).getroot()
        namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        sitemap_urls = [node.text or "" for node in sitemap_root.findall("s:url/s:loc", namespace)]
        for url in sitemap_urls:
            if not url.startswith(CANONICAL_ORIGIN):
                add_issue(issues, "ERROR", "sitemap.xml", f"Non-canonical origin: {url}")
                continue
            route = url.removeprefix(CANONICAL_ORIGIN).split("?", 1)[0]
            target = ROOT / route.lstrip("/")
            if route.endswith("/"):
                target /= "index.html"
            if not target.exists():
                add_issue(issues, "ERROR", "sitemap.xml", f"URL has no local page: {url}")
    except (ElementTree.ParseError, OSError) as exc:
        add_issue(issues, "ERROR", "sitemap.xml", f"Sitemap parse failed: {exc}")
        sitemap_urls = []

    existing = {path.relative_to(ROOT).as_posix() for path in pages}
    for priority in sorted(PRIORITY_PAGES - existing):
        add_issue(issues, "ERROR", priority, "Priority page is missing")

    expected_catalog_model_entities = len(products) * len(PRODUCT_CATALOG_PAGES)
    if catalog_model_entities != expected_catalog_model_entities:
        add_issue(
            issues,
            "ERROR",
            "product schema",
            f"Expected {expected_catalog_model_entities} catalog model entities, found {catalog_model_entities}",
        )

    counts = Counter(level for level, _, _ in issues)
    print(f"Audited HTML pages: {len(pages)}")
    print(f"Sitemap URLs: {len(sitemap_urls)}")
    print(f"Catalog model JSON-LD entities: {catalog_model_entities}")
    print(f"Errors: {counts['ERROR']} | Warnings: {counts['WARN']}")
    for level, page, message in issues:
        print(f"{level}\t{page}\t{message}")
    return 1 if counts["ERROR"] else 0


if __name__ == "__main__":
    sys.exit(main())

