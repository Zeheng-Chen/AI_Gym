"""Package only explicitly listed, reusable files. Never walk a user's working folders."""
import argparse
import codecs
from io import BytesIO
from pathlib import Path
import zipfile
import tempfile
import os
import subprocess

ROOT = Path(__file__).resolve().parents[1]
VERSION = "2.0"
DEST = ROOT / "下载"
STUDENT = {
    "AI-Gym练习场.html": "活动包/学员/AI-Gym练习场.html",
    "不用网页也能练.txt": "活动包/学员/不用网页也能练.txt",
    "续做模板.txt": "试行包/续做模板.txt",
}
CONTENTS = {
    "学员体验包": STUDENT,
    "组织者完整包": {
        "先读我.txt": "活动包/组织者/先读我.txt",
        "准备一期.html": "活动包/组织者/准备一期.html",
        "现场带练.html": "活动包/组织者/现场带练.html",
        "纯文字版.txt": "活动包/组织者/纯文字版.txt",
        **{"学员/"+k: v for k,v in STUDENT.items()},
        "现场/01-双周海报-A3.pdf": "活动包/现场/01-双周海报-A3.pdf",
        "现场/02-现场印刷包-A4.pdf": "活动包/现场/02-现场印刷包-A4.pdf",
        **{f"屏幕/{i:02}-{kind}.png": f"活动包/屏幕/{i:02}-{kind}.png"
           for i in [1,2] for kind in ["等候屏","竖版邀请","通知头图"]},
        "现场/现场物料一览.png": "预览/现场物料.png",
        "可选/双周带练点子.md": "运营/双周带练点子.md",
        "可选/两期试行与复盘.md": "运营/两期试行与复盘.md",
        "可选/经验收集.md": "工作组/00-统筹/经验收集.md",
    }
}


def package_file(key):
    return DEST / ("AI-Gym-" + key + "-V" + VERSION + ".zip")


def for_delivery(rel):
    file = ROOT / rel
    if file.is_symlink() or not file.resolve().is_relative_to(ROOT):
        raise ValueError(f"Unexpected path {rel}")
    data = file.read_bytes()
    if file.suffix in {".txt",".md",".html"}:
        text = data.decode("utf-8-sig").replace("\r\n", "\n")
        if file.suffix == ".txt":
            return codecs.BOM_UTF8 + text.replace("\n","\r\n").encode("utf-8")
        if file.suffix == ".html" and "{{" in text:
            raise ValueError(f"Unrendered template in {rel}")
        return text.encode("utf-8")
    return data


def archive(key):
    buf = BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name,source in CONTENTS[key].items():
            zi = zipfile.ZipInfo(name, date_time=(2027,1,1,0,0,0))
            zi.create_system = 3
            zi.external_attr = 0o100644 << 16
            z.writestr(zi, for_delivery(source), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return buf.getvalue()


def verify(key,raw):
    with zipfile.ZipFile(BytesIO(raw), "r") as z:
        if z.testzip() or z.namelist() != list(CONTENTS[key]):
            raise ValueError(f"Invalid manifest or file in {key}")
        for name,source in CONTENTS[key].items():
            if z.read(name) != for_delivery(source):
                raise ValueError(f"Out of date {name}")
        print(f"{key} · {len(z.namelist())} 个文件 · {len(raw):,} B")


def deliver(check=False):
    if not check:
        DEST.mkdir(exist_ok=True)
    for key in CONTENTS:
        path = package_file(key)
        data = path.read_bytes() if check else archive(key)
        verify(key,data)
        if not check:
            path.write_bytes(data)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--test-browser",metavar="NODE",help="复核、独立解压后，用指定 Node 运行离线测试")
    args=parser.parse_args()
    deliver(args.check or args.test_browser)
    if args.test_browser:
        with tempfile.TemporaryDirectory(prefix="AI Gym 离线检查 ") as workspace:
            for key in CONTENTS:
                with zipfile.ZipFile(package_file(key)) as book:
                    for name in CONTENTS[key]:
                        book.extract(name, Path(workspace)/key)
            subprocess.run([args.test_browser,str(ROOT/"工具"/"check.cjs"),"--packages-only"],
                           check=True,env={**os.environ,"AI_GYM_EXTRACTED":workspace})
