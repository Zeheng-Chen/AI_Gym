"""印刷与屏幕物料共用文字、路径与配色。修改后运行 assemble.py 和 render.cjs。"""
from pathlib import Path
import re
from assemble import ROOT, read, POLICY


def brand():
    return f'<span class="brand">{read("图形/标志.svg")}<span>AI Gym</span></span>'


def art(second=False, ident=''):
    svg = read("图形/问号跑道.svg")
    if second:
        bubble = re.search(r'<path id="balloon".*?/>',svg)[0]
        runner = svg.split("<!-- the messenger -->")[1].split("</svg>")[0]
        runner = runner.replace("translate(462 320) rotate(-11)", "translate(469 355) rotate(-11)")
        svg = read("图形/接力窗口.svg").replace("{{BUBBLE}}",bubble).replace("{{RUNNER}}",runner)
    if ident:
        for key in re.findall(r'id="([^"]+)"',svg):
            svg = svg.replace(f'id="{key}"',f'id="{ident}{key}"').replace(f'#{key}"',f'#{ident}{key}"').replace(f'#{key})',f'#{ident}{key})')
    return svg


TOPICS = [
    ("说不清哪里错了？", "让 AI 来问你。", "先借一句", "不用懂术语，<br>就说你刚才<br>看到了什么。", "请问我一个看着屏幕就能回答的问题。", "打开本期通知里的「AI Gym 练习场」，选「试个 3 分钟示范」。"),
    ("原对话舍不得动？", "换个窗口接着练。", "留下四行", "目标和限制<br>版本和步骤<br>核对结果<br>卡点与下一步", "收起旧聊天，只看四行，能接着做吗？", "打开「AI Gym 练习场」里的「续做卡」，写给自己，无需上交。"),
]


def poster(n):
    h1,h2,sticker,lines,prompt,cta = TOPICS[n]
    return f"""<section class="sheet a3 {'alt' if n else ''}">
    <header>{brand()}<span><i class="lanes"></i> 质量部　/　双周练习　0{n+1}</span></header>
    <h1>{h1}<br><em>{h2}</em></h1>
    <figure class="illustration">{art(n,'p'+str(n))}</figure>
    <aside><b>{sticker}</b><p>{lines}</p></aside>
    <div class="poster-foot"><div class="markline"><i class="checks"></i>{'给明天的自己' if n else '下次卡住，可以这样问'}</div>
    <p>{prompt}</p><small>{cta}</small></div>
    </section>"""


def head(txt):
    return f'<div class="sheethead">{brand()}<span>{txt}</span></div>'


def foot(n,txt):
    return f'<div class="pagefoot"><b class="page-number">{n:02} / 08</b>{txt}<i class="checks"></i></div>'


def full(n,label,title,lead,content,bottom,css=""):
    return f"""<section class="sheet a4 full {css}">{head(label)}
    <h1>{title}</h1><p class="lead">{lead}</p>{content}{foot(n,bottom)}</section>"""


def table(rows):
    return '<div class="setup">'+''.join(f'<div><strong>{k}</strong><p>{v}</p></div>' for k,v in rows)+'</div>'


def plan():
    floor = """<div class="floor">
    <div class="screen">投屏　/　等候画面</div><div class="coach">带练桌牌</div>
    <div class="seat">随身卡</div><div class="seat r">随身卡</div>
    <div class="seat b">续做卡</div><div class="seat r b">续做卡</div>
    <div class="door">入口海报</div><div class="wall">本期好问法</div>
    <svg viewBox="0 0 140 174" fill="none" stroke="#006858" stroke-width="3"><path d="M46 173V92Q46 70 69 70H117M46 100V6" stroke-dasharray="8 7"/><path d="M37 19l9-14 9 14m47 42 15 9-15 9"/></svg></div>"""
    rows = [
        ("门口", "选一张 A3 海报。没有 A3 打印机可缩印到 A4。无投屏时，另印第 5 页放在入口。"),
        ("带练位", "第 2 页沿虚线折成桌牌。第 8 页给带练同事。答疑后让学员亲手试一次。"),
        ("座位", "第 3 页每张 4 份，裁开自取。第 4 页给想手写的人。第 5 页每张 2 份，两人共用一份也可以。"),
        ("出口", "经允许再用第 6 页匿名小票，每张 8 份。第 7 页由带练填写，只写获准复用的练习经验。"),
        ("只有一张纸", "直接印第 5 页。现场读一遍，再把纸转过来看参考答案。没有电脑也能示范。")
    ]
    return full(1,"组织者　/　布置示意","从门口到工位，怎么摆？","A4 单面、实际大小打印。按需选页，不用整套印。下面以一间小会议室为例。",floor+table(rows),"第 2 页沿虚线折，第 3 至 6 页沿虚线裁。普通黑白打印也可用。")


def tent():
    lines = ''.join(f'<div class="fold" style="top:{top}mm"><i>折线</i></div>' for top in [43.5,148.5,253.5])
    return f"""<section class="sheet a4 tent">
    <div class="fold-label"><b>02　带练桌牌</b><span>沿三条虚线向背面折，让文字朝外。两端在底部重叠，用胶带固定。</span></div>
    <div class="face front"><header>{brand()}<span>练习答疑　/　随时可来</span></header>
    <h2>说不清也行。<br><em>来，一起看。</em></h2><p>只说你刚才看到了什么。<br>不用展示原来的聊天。</p><figure>{art(False,'tent')}</figure></div>
    <div class="face back"><header>{brand()}<span>给带练同事</span></header>
    <h2>最后一步，把鼠标交还给学员。</h2>
    <p><strong>先听</strong>　刚才点了哪里？屏幕上发生了什么？</p>
    <p><strong>再试</strong>　你来指一下，下次第一眼会看哪里？</p>
    <p><strong>停手</strong>　遇到权限、敏感内容或正式记录，按流程求助。</p></div>
    <div class="fold-label end"><span>底边搭接处</span><span>纸太软时可夹在现有桌牌架上</span></div>{lines}</section>"""


def quad(blank=False):
    title="续做卡　/　自己留" if blank else "随身卡　/　带回工位"
    header=f'<header>{brand()}<span>{title}</span></header>'
    if not blank:
        inside="""<h2>说不清哪里错了？<br><em>让 AI 来问你。</em></h2>
        <p class="quote">我不知道这叫什么。请先问我一个看着屏幕就能回答的问题，等我回答。先别改东西。</p>
        <p class="tiny"><b>怕弄坏</b>　原聊天留着，另开对话。复制练习文件夹，核对实际读写位置，只试副本。</p>
        <p class="tiny"><b>要核对</b>　对照一个小例子。遇到权限、安全提示或正式记录，先停下找人。</p>
        <p class="tiny"><b>做完了</b>　留一句下次还能用的话。收起旧聊天，只看这句话试一次。</p>
        <p class="write">下次我先看</p>"""
    else:
        fields = ["想得到什么？什么不能改？","哪份能用？下次怎么打开和操作？","我核对了什么？还有什么没试？","哪句话有用，或卡在哪？下一步呢？"]
        inside='<h2>明天，我从这里接着做。</h2>'+''.join(f'<p class="field"><strong>0{i}</strong> {line}</p>' for i,line in enumerate(fields,1))
        inside+='<p class="byline">只写练习内容。收起旧聊天看一遍，缺哪句就补哪句。</p>'
    cell=f'<article class="pocket">{header}{inside}</article>'
    return '<section class="sheet a4 quads">'+4*cell+'</section>'


def demo():
    cell=f"""<article class="half">{head("纸上示范　/　不用电脑也能练")}
    <h2>它说已保存，桌面却没有。先问什么？</h2>
    <p>你可以说“我不知道这是怎么回事。请先问我一个看着屏幕能回答的问题。”<br>同伴扮演 AI，问“最后一行写了什么？”一个人也可以，先遮住下方答案。</p>
    <div class="pair"><div><span class="caption">01　看到的提示</span><p>已处理 3 行<br>已保留原文件<br>已保存到「结果」文件夹</p></div>
    <div><span class="caption">02　打开文件核对</span><p>示例　橙色、蓝色、绿色<br>实际　橙色、蓝色、绿色<br>共 3 行，刚刚更新</p></div></div>
    <p><b>试着说出来</b>　你先去哪里找？怎样知道找对了、内容也对了？</p>
    <div class="flip">先看保存提示，打开练习副本里的「结果」，核对更新时间，再对照三行内容。只看文件名或时间还不够。下次看不懂时，先问 AI “我应该看哪里？”</div></article>"""
    return '<section class="sheet a4">'+2*cell+'</section>'


def tickets():
    def boxes(*words):
        return '　'.join('<i class="box"></i>'+s for s in words)
    cell=f"""<article class="ticket"><header>{brand()}<span>自愿反馈　/　不用写名字</span></header>
    <h3>收起旧聊天后，我能接着做吗？</h3>
    <p>{boxes("自己能","看提示后能")}<br>{boxes("仍卡住","今天没试")}</p>
    <p>{boxes("首次参加","上期参加过","其他")}</p>
    <p class="fine">每组最多选一项。只交这张，个人续做卡自己留。<br>仅用于调整带练方式，可以不交。</p></article>"""
    return '<section class="sheet a4 tickets">'+8*cell+'</section>'


def wall():
    example="""<div class="sample"><b>示范　/　你可以从这样一句开始</b>
    <p>不确定文件存在哪儿，先问“我该看哪个位置？”再比对完整位置和文件内容。看到权限提示时停止操作。</p></div>"""
    slots=''.join(f'<article><span>0{i}</span><div><p>碰到</p><p>我问</p><p>我用这一步核对</p></div></article>' for i in range(1,4))
    return full(7,"方法展示　/　带练填写","这句话，你也可以拿去用。","先照着试，下次改成自己的话。原来的做法更省事，也值得说。",example+slots,"只写获准复用、去掉身份并用练习材料核对过的做法。无需贴聊天截图。","wall")


def coach():
    rows = [
        ("开场 3 分钟","打开练习场，选三分钟示范。先让大家自己看最后一行，再对照结果。不点名，不收屏幕。没有电脑就用第 5 页。"),
        ("进入本期","给出既定题目、材料和预期结果。请大家先说一处可以核对的地方。环境没通过就交给环境负责人。"),
        ("第 0–1 分钟","第一次做出结果或决定暂停时，开始这 8 分钟。先保留原聊天和文件，复制练习文件夹，确认读写位置。"),
        ("第 1–3 分钟","续做卡留四行。还没做完就写待确认。只在获准的工具里用去掉路径和敏感信息的练习内容。"),
        ("第 3–6 分钟","卡住的人请 AI 追问一个现象。做完的人收起旧聊天，照卡找回成果、核对一处。随时能找人帮忙。"),
        ("第 6–8 分钟","把鼠标交还给学员，让他再做一次安全检查。问“下次你会先看哪里？”缺哪句就补哪句。")
    ]
    content='<div class="hook">“你不需要知道问题叫什么。就用刚才想问同事的那句话，让 AI 先问你。”</div>'+table(rows)
    content+='<p class="close"><b>收尾</b>　“后来又在哪件事上用过这招？算上核对和维护，更省事吗？”<br>自愿分享。与权限、安全、正式记录或客户系统有关时，先停下找相应负责人。</p>'
    return full(8,"带练口袋稿　/　组织者用","先练开口，再练接手。","3 分钟开场和 8 分钟续做演示穿插在既定练习里，完整练习时长另计。",content,"第二期先给三分钟独立尝试，再开放提示。首次参加者始终可以看完整示范。","coach")


def document(title,size,content,css='印刷.css'):
    page_rule='@page{size:'+size+';margin:0}' if size else ''
    return f"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">{POLICY}
<title>{title}</title><style>{read('公共.css')}
{read(css)}{page_rule}</style></head><body>{content}</body></html>"""


def output(key,doc):
    dest=ROOT/"tmp"/"build"/(key+".html")
    dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(doc,encoding="utf-8",newline="\n")


def digital(kind,n):
    main,em,_,__,prompt,cta=TOPICS[n]
    title=f'<h1>{main}<br><em>{em}</em></h1>'
    tag="带走四行" if n else "先试 3 分钟"
    badge=f'<b class="sticker">{tag}</b>'
    top=f'<header>{brand()}<span>质量部　/　双周练习　0{n+1}</span></header>'
    if kind=="wide":
        cta="收起旧聊天，试着找回结果，亲自复核一处。" if n else "打开本期通知里的「AI Gym 练习场」，一起试。"
        prompt="留四行给自己。原聊天不动，换个对话也能接着做。" if n else "不用知道问题叫什么。就用刚才想问同事的那句话开头。"
        content=f'{top}{title}<p class="description">{prompt}</p>{badge}<div class="cta"><i class="lanes"></i>{cta}</div>'
    elif kind=="social":
        cta="打开本期练习场，写张只给自己的续做卡。" if n else "无需写代码。打开本期练习场，先看离线示范。"
        content=f'{top}{title}{badge}<div class="action"><p>{prompt}</p><span>{cta}</span></div>'
    elif kind=="message":
        prompt="原来的成果留好，另开一个对话，亲自复核一步。" if n else "只说你看到了什么。不会写代码也能参加。"
        content=f'<div class="ribbon">{brand()}<i class="checks"></i>双周练习　0{n+1}</div>{title}{badge}<p>{prompt}</p>'
    else:
        content=f'<div class="ribbon">{brand()}<i class="checks"></i><span class="eyebrow">双周练习　/　现场与自学</span></div>{title}<p>三分钟开口　　八分钟接手　　下一次自己试</p>'
    return f'<div class="design {kind} {"alt" if n else ""}">{content}<figure>{art(n,kind+str(n))}</figure></div>'


def generate():
    output('A3',document('AI Gym · 双周海报','A3 portrait',poster(0)+poster(1)))
    sheets=[plan(),tent(),quad(),quad(True),demo(),tickets(),wall(),coach()]
    output('A4',document('AI Gym · 现场印刷包','A4 portrait',''.join(sheets)))
    designs = [digital(kind,n) for n in range(2) for kind in ('wide','social','message')]
    output('screens',document('AI Gym · 屏幕物料','', ''.join(designs)+digital('banner',0),'屏幕.css'))


if __name__=="__main__":
    generate()
