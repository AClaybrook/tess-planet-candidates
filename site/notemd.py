"""A small Markdown renderer for the note (site/content/note.md) and REJECTION.md.

It covers the subset of Pandoc Markdown those files use: front matter, headings with {.unnumbered},
numbered sections (as pandoc --number-sections --shift-heading-level-by=-1), paragraphs, hard line
breaks, bullet and numbered lists, pipe tables, figures, fenced divs (::: {.class}), raw inline HTML,
links, bare URLs, **bold**, *italic* and `code`. Standard library only, so the site builds without pandoc.
"""
import html
import re

_TAG = re.compile(r"</?[A-Za-z][^<>]*>|<!--.*?-->")


def slug(text):
    s = re.sub(r"<[^>]+>", "", text).lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "section"


def inline(text, img_prefix=""):
    """Render inline Markdown to HTML."""
    keep = []

    def stash(s):
        keep.append(s)
        return f"\x00{len(keep) - 1}\x00"

    text = re.sub(r"`([^`]+)`", lambda m: stash(f"<code>{html.escape(m.group(1), quote=False)}</code>"), text)
    text = _TAG.sub(lambda m: stash(m.group(0)), text)

    def link(m):
        label, url = m.group(1), m.group(2).strip()
        ext = url.startswith("http")
        attrs = ' rel="noopener"' if ext else ""
        return stash(f'<a href="{html.escape(url)}"{attrs}>') + label + stash("</a>")

    text = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, text)
    text = re.sub(r"(?<![\"'=(])\bhttps?://[^\s<>()]+[^\s<>().,;:]",
                  lambda m: stash(f'<a href="{html.escape(m.group(0))}" rel="noopener">{html.escape(m.group(0))}</a>'), text)
    text = text.replace("\\*", stash("*")).replace("\\_", stash("_"))
    text = re.sub(r"&(?![a-zA-Z]+;|#\d+;)", "&amp;", text)
    text = text.replace("<", "&lt;").replace(">", "&gt;")
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", text)
    while "\x00" in text:
        text = re.sub(r"\x00(\d+)\x00", lambda m: keep[int(m.group(1))], text)
    return text


def _table(lines, caption_id=None, caption_short=None, img_prefix=""):
    def cells(line):
        line = line.strip()
        if line.startswith("|"):
            line = line[1:]
        if line.endswith("|"):
            line = line[:-1]
        return [c.strip() for c in re.split(r"(?<!\\)\|", line)]

    head = cells(lines[0])
    aligns = []
    for c in cells(lines[1]):
        aligns.append("right" if c.endswith(":") and not c.startswith(":") else "center" if c.startswith(":") and c.endswith(":") else "")
    out = ['<div class="table-wrap" tabindex="0"' + (f' role="region" aria-labelledby="{caption_id}"' if caption_id else ' role="region" aria-label="Table"') + '>',
           '<table class="doc-table"' + (f' aria-describedby="{caption_id}"' if caption_id else "") + ">"]
    if caption_short:
        out.append(f'<caption class="visually-hidden">{caption_short}</caption>')
    out.append("<thead><tr>" + "".join(f'<th scope="col">{inline(h, img_prefix)}</th>' for h in head) + "</tr></thead><tbody>")
    for line in lines[2:]:
        row = cells(line)
        first = any(c == "**here**" for c in row)
        tr_cls = ' class="first-row"' if first else ""
        tds = []
        for c in row:
            num_cls = ' class="num"' if re.fullmatch(r"[−\-–+]?[\d,.]+%?\*?", c) else ""
            tds.append(f"<td{num_cls}>{inline(c, img_prefix)}</td>")
        out.append(f"<tr{tr_cls}>" + "".join(tds) + "</tr>")
    out.append("</tbody></table></div>")
    return "\n".join(out)


def render(md, img_prefix="", number=True, heading_offset=1, id_prefix=""):
    """Return a list of sections: dicts with level, num, title, id, html (the body up to the next heading).

    The first item (level 0) holds anything before the first heading."""
    md = md.replace("\r\n", "\n")
    if md.startswith("---\n"):
        md = md[md.index("\n---", 4) + 4:]
    lines = md.split("\n")
    sections = [{"level": 0, "num": "", "title": "", "id": "", "html": []}]
    counters = [0, 0, 0, 0]
    i = 0
    para = []
    caption = {"id": None, "short": None}

    def emit(s):
        sections[-1]["html"].append(s)

    def flush():
        if para:
            text = "\n".join(para)
            text = re.sub(r"(  |\\)\n", "<br>\n", text)
            body = inline(text, img_prefix)
            m = re.match(r"\*\*((?:Table|Figure) [A-Z]?\d+)\.", para[0])
            if m:
                cid = id_prefix + slug(m.group(1))
                caption.update(id=cid, short=m.group(1))
                emit(f'<p class="caption" id="{cid}">{body}</p>')
            else:
                emit(f"<p>{body}</p>")
            para.clear()

    while i < len(lines):
        line = lines[i]
        s = line.strip()
        if not s:
            flush()
            i += 1
            continue
        if s.startswith("<!--"):
            flush()
            while "-->" not in lines[i]:
                i += 1
            i += 1
            continue
        m = re.match(r"^(#{1,6})\s+(.*?)\s*(\{[^}]*\})?\s*$", line)
        if m:
            flush()
            level = len(m.group(1)) - 1  # '##' is a top-level section of the note
            attrs = m.group(3) or ""
            title = m.group(2)
            numbered = number and ".unnumbered" not in attrs and "{-}" not in attrs and level >= 1
            num = ""
            if numbered:
                counters[level - 1] += 1
                for k in range(level, len(counters)):
                    counters[k] = 0
                num = ".".join(str(c) for c in counters[:level])
            sections.append({"level": level, "num": num, "title": inline(title, img_prefix),
                             "id": id_prefix + slug(title), "html": []})
            i += 1
            continue
        if s.startswith(":::"):
            flush()
            cls = re.search(r"\.([\w-]+)", s)
            emit(f'<div class="{cls.group(1)}">' if cls else "</div>")
            i += 1
            continue
        m = re.match(r"^!\[(.*)\]\(([^)]+)\)\s*$", s)
        if m:
            flush()
            cap = inline(m.group(1), img_prefix)
            alt = html.escape(re.sub(r"<[^>]+>", "", cap), quote=True)
            emit(f'<figure class="doc-figure"><img src="{img_prefix}{m.group(2)}" alt="{alt}" loading="lazy">'
                 f"<figcaption>{cap}</figcaption></figure>")
            i += 1
            continue
        if s.startswith("|") and i + 1 < len(lines) and re.match(r"^\s*\|?\s*:?-{3,}", lines[i + 1]):
            flush()
            tl = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                tl.append(lines[i])
                i += 1
            emit(_table(tl, caption["id"], caption["short"], img_prefix))
            caption.update(id=None, short=None)
            continue
        m = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", line)
        if m and not para:
            ordered = m.group(2)[0].isdigit()
            tag = "ol" if ordered else "ul"
            items = []
            while i < len(lines):
                mm = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", lines[i])
                if mm and len(mm.group(1)) == len(m.group(1)) and (mm.group(2)[0].isdigit()) == ordered:
                    items.append([mm.group(3)])
                    i += 1
                elif lines[i].strip() and lines[i].startswith(" ") and items:
                    items[-1].append(lines[i].strip())
                    i += 1
                else:
                    break
            emit(f"<{tag}>" + "".join(f"<li>{inline(' '.join(it), img_prefix)}</li>" for it in items) + f"</{tag}>")
            continue
        para.append(line.rstrip("\n"))
        i += 1
    flush()
    for sec in sections:
        sec["html"] = "\n".join(sec["html"])
    return sections


def heading(sec, base_level=2):
    tag = f"h{min(6, base_level + sec['level'] - 1)}"
    num = f'<span class="secnum">{sec["num"]}</span> ' if sec["num"] else ""
    return f'<{tag} id="{sec["id"]}">{num}{sec["title"]}</{tag}>'


def to_html(sections, base_level=2):
    out = []
    for sec in sections:
        if sec["level"]:
            out.append(heading(sec, base_level))
        out.append(sec["html"])
    return "\n".join(out)


def toc(sections, max_level=2):
    items = [s for s in sections if 1 <= s["level"] <= max_level]
    out = ['<ol class="toc-list">']
    for s in items:
        title = re.sub(r"<[^>]+>", "", s["title"])
        num = f'<span class="secnum">{s["num"]}</span> ' if s["num"] else ""
        out.append(f'<li class="toc-l{s["level"]}"><a href="#{s["id"]}">{num}{title}</a></li>')
    out.append("</ol>")
    return "\n".join(out)


def select(sections, titles):
    """The top-level sections whose plain titles are in `titles`, with their subsections."""
    out, on = [], False
    for s in sections:
        if s["level"] == 1:
            on = re.sub(r"<[^>]+>", "", s["title"]) in titles
        if on and s["level"] >= 1:
            out.append(s)
    return out
