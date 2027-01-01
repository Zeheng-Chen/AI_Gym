"""用 Python 标准库把共用样式、图形和内容组装成可直接双击的离线文件。"""
from pathlib import Path
import html
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "源文件"
OUT = ROOT / "活动包"
POLICY = """<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'">"""
ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 12h17M13 5l7 7-7 7" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def read(rel):
    return (SOURCE / rel).read_text("utf-8").strip()


def write(rel, data):
    file = OUT / rel
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(data + "\n", encoding="utf-8", newline="\n")
    print(file.relative_to(ROOT), file.stat().st_size)


def render(template, **extra):
    scope = dict(POLICY=POLICY, LOGO=read("图形/标志.svg"), TRACK=read("图形/问号跑道.svg"),
                 ARROW=ARROW, COMMON_CSS=read("公共.css"), COMMON_JS=read("公共.js"))
    scope.update(extra)
    return re.sub(r"\{\{([A-Z_]+)\}\}", lambda match: scope[match[1]], read(template))


def moves():
    rows = []
    for i, row in enumerate(json.loads(read("问法.json")), 1):
        txt = {k: html.escape(v) for k, v in row.items()}
        rows.append(f"""<details{' open' if i == 1 else ''}>
<summary><span class="mono">{i:02}</span>{txt['title']}</summary>
<blockquote id="move{i}">{txt['ask']}</blockquote>
<div class="row"><button class="btn small secondary" data-copy="move{i}">复制这句</button>
<button class="linkbtn adapt" data-move="{i}" data-alt="{txt['alt']}" data-label="{txt['title']}">换一种问法</button></div>
<p class="note">{txt['check']}</p></details>""")
    return "\n".join(rows)


def build():
    from printkit import art
    student = render("练习场.html", LEARN_JS=read("练习场.js"), LEARN_CSS=read("练习场.css"),
                     MOVES=moves(), RELAY_ART=art(True,"second"))
    write("学员/AI-Gym练习场.html", student)
    # Never let a nested HTML closing tag terminate the host script element.
    template = json.dumps(student, ensure_ascii=False).replace("<", r"\u003c")
    organizer = render("准备一期.html", STUDENT=template, PREP_JS=read("准备一期.js"), ART_JS=read("配图.js"),
                       PREP_CSS=read("准备一期.css"), RELAY_ART=art(True,"other"))
    write("组织者/准备一期.html", organizer)
    live = render("现场带练.html", LIVE_JS=read("现场带练.js"), LIVE_CSS=read("现场带练.css"),
                  RELAY_ART=art(True, "other"))
    write("组织者/现场带练.html", live)


if __name__ == "__main__":
    build()
