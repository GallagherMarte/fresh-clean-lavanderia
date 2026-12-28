#!/usr/bin/env python3
"""Validate local links and stage the static site for GitHub Pages."""

import argparse
import re
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_SHORTS = {
    "aaoTq_3h9MY",
    "xOvIIIr3UHI",
    "NdktevMjOU4",
    "ngTGktgwCd4",
}


class SiteParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.duplicate_ids = set()
        self.references = []
        self.iframes = []

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        element_id = attrs.get("id")
        if element_id:
            if element_id in self.ids:
                self.duplicate_ids.add(element_id)
            self.ids.add(element_id)

        for attr_name in ("href", "src"):
            reference = attrs.get(attr_name)
            if reference:
                self.references.append((attr_name, reference))

        if tag == "iframe":
            self.iframes.append(attrs)


def local_path(reference, base_dir):
    parsed = urlsplit(reference)
    if parsed.scheme or parsed.netloc or reference.startswith("//"):
        return None

    path = unquote(parsed.path)
    if not path:
        return None
    if path.startswith("/"):
        raise ValueError(f"root-relative path does not work on project Pages: {reference}")

    resolved = (base_dir / path).resolve()
    try:
        resolved.relative_to(ROOT)
    except ValueError as error:
        raise ValueError(f"path escapes the repository: {reference}") from error
    return resolved


def validate_html():
    html_path = ROOT / "index.html"
    parser = SiteParser()
    parser.feed(html_path.read_text(encoding="utf-8"))
    parser.close()
    errors = []

    for duplicate in sorted(parser.duplicate_ids):
        errors.append(f"duplicate HTML id: {duplicate}")

    for attr_name, reference in parser.references:
        try:
            target = local_path(reference, ROOT)
        except ValueError as error:
            errors.append(str(error))
            continue

        if target is None:
            fragment = unquote(urlsplit(reference).fragment)
            if fragment and fragment not in parser.ids:
                errors.append(f"missing in-page target: #{fragment}")
            continue

        if target.is_dir():
            target = target / "index.html"
        if not target.is_file():
            errors.append(f"missing local {attr_name} target: {reference}")

    iframe_ids = []
    for iframe in parser.iframes:
        parsed = urlsplit(iframe.get("src", ""))
        if parsed.hostname != "www.youtube-nocookie.com":
            errors.append("YouTube iframe must use youtube-nocookie.com")
            continue
        video_id = parsed.path.rsplit("/", 1)[-1]
        iframe_ids.append(video_id)
        params = dict(item.split("=", 1) for item in parsed.query.split("&") if "=" in item)
        if params.get("autoplay") != "0":
            errors.append(f"autoplay must be disabled for Short {video_id}")
        if iframe.get("loading") != "lazy":
            errors.append(f"Short {video_id} must load lazily")
        if not iframe.get("title"):
            errors.append(f"Short {video_id} is missing an accessible title")
        if "allowfullscreen" not in iframe:
            errors.append(f"Short {video_id} must allow fullscreen")

    if len(iframe_ids) != len(EXPECTED_SHORTS) or set(iframe_ids) != EXPECTED_SHORTS:
        errors.append("expected exactly the four requested YouTube Shorts")

    css_path = ROOT / "css" / "styles.css"
    css = css_path.read_text(encoding="utf-8")
    for match in re.finditer(r"url\(\s*(['\"]?)(.*?)\1\s*\)", css, re.IGNORECASE):
        reference = match.group(2).strip()
        if not reference or reference.startswith("#"):
            continue
        try:
            target = local_path(reference, css_path.parent)
        except ValueError as error:
            errors.append(str(error))
            continue
        if target is not None and not target.is_file():
            errors.append(f"missing local CSS asset: {reference}")

    return errors


def stage_site(output_dir):
    output = output_dir.resolve()
    try:
        output.relative_to(ROOT)
    except ValueError as error:
        raise ValueError("staging directory must be inside the repository") from error
    if output == ROOT or output.exists():
        raise ValueError(f"staging directory already exists or is unsafe: {output}")

    output.mkdir(parents=True)
    for entry in ("index.html", "css", "js", "assets"):
        source = ROOT / entry
        target = output / entry
        if source.is_dir():
            shutil.copytree(source, target)
        else:
            shutil.copy2(source, target)


def main():
    argument_parser = argparse.ArgumentParser(description=__doc__)
    argument_parser.add_argument(
        "--output-dir",
        type=Path,
        help="copy the validated site into a new directory for Pages artifact upload",
    )
    args = argument_parser.parse_args()

    errors = validate_html()
    if errors:
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        return 1

    if args.output_dir:
        try:
            stage_site(args.output_dir)
        except (OSError, ValueError) as error:
            print(f"ERROR: {error}", file=sys.stderr)
            return 1

    print("Static site validation passed.")
    if args.output_dir:
        print(f"Pages site staged in {args.output_dir}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
