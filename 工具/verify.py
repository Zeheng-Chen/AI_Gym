"""Check local links, printed pages, text extraction, screen dimensions and release files."""
import re
import struct
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote
from pypdf import PdfReader
from package_kit import ROOT,deliver


def check(condition, message):
    if not condition:
        raise ValueError(message)


class LocalHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.external=[]
        self.ids=set()
        self.duplicates=set()
        self.targets=[]

    def handle_starttag(self,tag,attributes):
        attrs=dict(attributes)
        if "id" in attrs:
            if attrs["id"] in self.ids:
                self.duplicates.add(attrs["id"])
            self.ids.add(attrs["id"])
        for attr in ("src","href","action"):
            target=attrs.get(attr,"")
            if target.startswith("#"):
                self.targets.append(target[1:])
            elif target:
                self.external.append(target)


def references():
    count=0
    paths=[ROOT/"README.md",ROOT/"AI-Gym-双周活动方案.md"]
    for folder in ['工作组','设计','运营','工具']:
        paths.extend((ROOT/folder).rglob("*.md"))
    for path in paths:
        for link in re.findall(r'\]\(([^)]+)\)',path.read_text('utf-8')):
            if link.startswith(('http:','https:','#')): continue
            dest=(path.parent/unquote(link.split('#')[0])).resolve()
            check(dest.is_relative_to(ROOT) and dest.exists(),f"{path.name} broken link {link}")
            count+=1
    for page in [ROOT/'活动包'/rel for rel in ('学员/AI-Gym练习场.html','组织者/准备一期.html','组织者/现场带练.html')]:
        parsed=LocalHTML()
        content=page.read_text('utf-8')
        parsed.feed(content)
        check(not parsed.external,f"External source in {page}: {parsed.external}")
        check(not parsed.duplicates,f"Duplicate elements: {parsed.duplicates}")
        check(set(parsed.targets)<=parsed.ids,f"Broken target in {page}")
        check("connect-src 'none'" in content,f"Check offline policy for {page}")
        count+=len(parsed.targets)
    print('本地链接和离线入口通过',count)


def print_files():
    expected={
      "A3":((297,420),["说不清哪里错了","原对话舍不得动"]),
      "A4":((210,297),["从门口到工位","鼠标交还给学员","下次我先看","明天，我从这里","最后一行","仍卡住","我用这一步核对","先练开口"])
    }
    for size,(dims,phrases) in expected.items():
        path,=(ROOT/"活动包"/"现场").glob("*"+size+".pdf")
        pdf=PdfReader(path)
        check(not pdf.attachments and len(pdf.pages)==len(phrases),path.name)
        for i,(page,phrase) in enumerate(zip(pdf.pages,phrases),1):
            shape=(page.mediabox.width*25.4/72,page.mediabox.height*25.4/72)
            check(all(abs(a-b)<0.4 for a,b in zip(shape,dims)),str(shape))
            t=page.extract_text().replace(" ","")
            check(phrase in t, f'Missing phrase {phrase} on {size}/{i}')
            check(not re.search(r'[\u2e80-\u2fd5\ufffd]',t),f'Copy/paste check {size}/{i}')
        print(size,'页数、尺寸、中文抽取通过')
    for i in (1,2):
        for key,wh in {"竖版邀请":(1080,1440),"等候屏":(1920,1080),"通知头图":(1600,520)}.items():
            png=ROOT/"活动包"/"屏幕"/f'{i:02}-{key}.png'
            data=png.read_bytes()
            check(data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==wh,png.name)
    print('6 张屏幕图尺寸通过')


if __name__=="__main__":
    references()
    print_files()
    deliver(check=True)
