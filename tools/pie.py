"""PIE transcript portal. Python 3.10+, standard library only."""
from __future__ import annotations

import argparse
import bisect
import collections
import datetime as dt
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
REPO = "https://github.com/X-lab2017/Tech-Human-Future"
SITE = "https://www.x-lab.info/Tech-Human-Future/"
SHOW = "后互联网时代的乱弹"
CN = dt.timezone(dt.timedelta(hours=8))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def clock(seconds):
    seconds = int(seconds)
    return f"{seconds // 3600:02d}:{seconds // 60 % 60:02d}:{seconds % 60:02d}"


def seconds(clock_string):
    hours, mins, secs = map(int, clock_string.split(":"))
    require(0 <= mins < 60 and 0 <= secs < 60 and hours >= 0, f"无效时间 {clock_string}")
    return 3600 * hours + 60 * mins + secs


def name(e):
    return "四周年特别篇" if e["id"] == "SP4" else e["label"]


def md(value):
    return re.sub(r"([\\\x60|*_\[\]<>])", r"\\\1", str(value))


def read_index(root=ROOT):
    indexes = [json.loads(x.read_text("utf-8")) for x in sorted((root / "catalog").glob("[0-9][0-9][0-9][0-9].json"))]
    require(indexes, "缺少年度目录")
    return indexes


def listen(e, sec=0):
    return f"{SITE}listen.html?ep={e['id']}&t={int(sec)}"


def year_page(c):
    y, eps = c["year"], c["episodes"]
    chapters = sum(len(e["chapters"]) for e in eps)
    total = clock(sum(e["duration"] for e in eps))
    counts = f"{chapters} 个话题，合计 {total}" if all(e.get("duration_basis")!="srt" for e in eps) else f"时长按末条字幕估算，合计约 {total}"
    rows = [f"# {y} 年节目单", "",
            f"[回到首页](../../README.md)　·　[订阅节目](https://wav.pub/p/pie)　·　[文字来源](../../catalog/README.md)", "",
            f"{len(eps)} 期，{counts}。按北京时间倒序排列。点击标题读文稿，点「边听边读」可以在文字和原音间跳转。", "",
            "日期 | 文字稿 | 时长 | 回听与字幕", "---|---|---:|---"]
    for e in reversed(eps):
        k = e["id"]
        title = f"SP4 · {name(e)}" if k == "SP4" else name(e)
        rows.append(f"{e['date'][5:]} | [{md(title)}]({k}.txt) | {clock(e['duration'])} | [边听边读]({listen(e)}) · [节目页]({e['homepage']}) · [SRT](../../subtitles/{y}/{k}.srt)")
    return "\n".join(rows) + "\n"
# Reading, validation and ingest use only the standard library.
def parse_srt(data):
    raw = data.decode("utf-8-sig").replace("\r\n","\n").replace("\r","\n").strip()
    def ms(st):
        main, sub = re.split(r"[,\.]", st)
        return 1000 * seconds(main) + int(sub.ljust(3, "0"))
    cues = []
    for i, block in enumerate(re.split(r"\n[ \t]*\n", raw), 1):
        idx, stamp, *content = block.splitlines()
        require(idx.strip().isdigit() and content, f"SRT 第 {i} 段格式有误")
        t = re.fullmatch(r"(\d+:\d\d:\d\d[,.]\d{1,3})\s+-->\s+(\d+:\d\d:\d\d[,.]\d{1,3})", stamp.strip())
        require(t, f"第 {i} 段时间有误")
        cues.append([ms(t[1]),ms(t[2])," ".join(x.strip() for x in content).strip()])
    return cues


def stamp(ms):
    return clock(ms // 1000) + f",{ms % 1000:03d}"


def render_srt(v):
    return "".join(f"{i}\r\n{stamp(a)} --> {stamp(b)}\r\n{s}\r\n\r\n"
                   for i,(a,b,s) in enumerate(v,1)).encode("utf-8")


def join(cues):
    return re.sub(r"([a-zA-Z0-9])\x01(?=[a-zA-Z0-9])", r"\1 ",
                  "\x01".join(v[2] for v in cues)).replace("\x01","")


def start_index(v, chapters):
    starts = [a for a,b,s in v]
    return [0] + [max(0,bisect.bisect_right(starts,c["start"]*1000)-1) for c in chapters[1:]]


def split_paras(v, chapters):
    force = set(start_index(v, chapters))
    par = [0]
    chars = 0
    for i,(start,end,text) in enumerate(v):
        gap = start - v[i-1][1]
        span = start-v[par[-1]][0]
        if i and (i in force or chars>=125 or span>=32000 or gap>=3500 or
                  (chars>=72 and (gap>=720 or v[i-1][2].endswith(("？","！","。"))))):
            par.append(i)
            chars=0
        chars+=len(text)
    return par


def pack_txt(e, v):
    par = split_paras(v, e["chapters"])
    head = [f"《{SHOW}》  {e['label']}", f"{e['date']}  ·  {clock(e['duration'])}  ·  {e['source_note']}",
            "节目页  "+e["homepage"],"原音  "+e["audio"],"", "话题导航  /  时点为近似值",""]
    head.extend(f"{clock(c['start'])}  {c['label']}" for c in e["chapters"])
    head+=["","字幕正文  /  机器转写，引用请核对原音",""]
    for l,r in zip(par,par[1:]+[len(v)]):
        head.extend([f"[{clock(v[l][0]//1000)}]  {join(v[l:r])}",""])
    return "\n".join(head).encode("utf-8-sig"), len(par)


def validate(v, duration, title):
    require(v and duration > 0, f"{title} 时间或正文为空")
    prev=0
    for j,(a,b,s) in enumerate(v,1):
        require(prev<=a<b and s.strip(), f"{title} 字幕 {j} 空白或时间无效")
        prev=b
    require(abs(v[-1][1]-int(duration)*1000)<60000, f"{title} 末条与节目时长相差至少一分钟，请核音")


def clean(v):
    fixed=[]
    changes=[]
    for i,(a,b,text) in enumerate(v,1):
        s=re.sub("[\u200b\u200c\ufeff]","",text).strip()
        before=s
        if a<90000:
            s=re.sub("后互联(?:网)?时(?:代)?的?(?:论乱谈|乱谈|论坛)|后互[亮量]网时代的乱谈","后互联网时代的乱弹",s)
            s=re.sub(r"赵[丽莉](?=(?:是|我|在|啊?跟|啊?在周末|我们))","照例",s)
            s=re.sub("赵律[师诗](?=我跟)","照例是",s)
            s=re.sub("赵[丽莉]诗(?=我跟)","照例是",s)
            s=s.replace("我是庄彪伟","我是庄表伟")
        if a==b and fixed and fixed[-1][2]==s and fixed[-1][1]==a:
            changes.append((i,stamp(a),before,"","与前条同文同终点且零时长，原件保留"))
            continue
        if before!=s:
            changes.append((i,stamp(a),before,s,"片头节目名、主持人自报姓名或固定开场词"))
        fixed.append([a,b,s])
    return fixed,changes


def count_han(v):
    return sum(len(re.findall("[\u3400-\u9fff]",s)) for a,b,s in v)


def encode(o,pretty=False):
    return (json.dumps(o,ensure_ascii=False,indent=2 if pretty else None,
                       separators=None if pretty else (",",":"))+"\n").encode("utf-8")


def metadata(k,title,date,homepage,audio,duration,source,chapters,data,label=None):
    require(re.fullmatch(r"(?:[1-9]\d*|SP[1-9]\d*|X\d+)",k), "期号须为正整数、SPn 或 Xnn")
    day=dt.date.fromisoformat(date)
    require(day.isoformat()==date, "发布日期必须采用 YYYY-MM-DD")
    require(all(urlsplit(u).scheme=="https" and urlsplit(u).hostname for u in (homepage,audio,source) if u), "链接须为 HTTPS")
    require(title and homepage and audio and chapters,"请补充标题、节目页、原音或话题")
    label=label or ((f"第{k}期 " if k.isdigit() else f"{k} ")+title)
    cues,fixes=clean(parse_srt(data))
    estimated = not duration
    if estimated: duration=(cues[-1][1]+999)//1000
    validate(cues,duration,k)
    srt=render_srt(cues)
    e=dict(id=k,title=title,label=label,date=date,duration=int(duration),homepage=homepage,audio=audio,
           source_url=source or None,original_sha256=digest(data),srt_sha256=digest(srt),
           source_note="字幕整理 · 时长据字幕末条估算" if estimated else "字幕整理",
           cues=len(cues),hanzi=count_han(cues),chapters=chapters)
    txt,ct=pack_txt(e,cues)
    e.update(txt_sha256=digest(txt),paragraphs=ct)
    return e,txt,srt,fixes
def all_rows(indexes):
    return [e for c in indexes for e in c["episodes"]]


def paths(e):
    y,k=e["date"][:4],e["id"]
    return (f"originals/{y}/{k}.srt",f"subtitles/{y}/{k}.srt",f"transcripts/{y}/{k}.txt")


def paragraphs(e,root=ROOT):
    lines=(root/paths(e)[2]).read_text(encoding="utf-8-sig").splitlines()
    return [(seconds(m[1]),j,m[2]) for j,s in enumerate(lines,1)
            if (m:=re.fullmatch(r"\[(\d+:\d\d:\d\d)\]  (.+)",s))]


def validate_chapters(e,groups):
    prev=-1
    for t in e["chapters"]:
        require(isinstance(t["start"],int) and prev<t["start"]<e["duration"],e["id"]+" 话题时间越界或重复")
        require(t["group"] in groups and t['label'].strip(),e["id"]+" 话题类别或名称有误")
        prev=t["start"]
    require(prev>=0, e["id"]+" 缺少话题")


def audit(indexes,root=ROOT):
    eps=all_rows(indexes)
    for field in ("id","homepage","audio","srt_sha256","original_sha256"):
        require(len(set(e[field] for e in eps))==len(eps),field+" 出现重复")
    nums={int(e["id"]) for e in eps if e["id"].isdigit()}
    if nums:
        missing=sorted(set(range(1,max(nums)+1))-nums)
        if missing:
            print("缺期提示",missing,file=sys.stderr)
    for c in indexes:
        dates=[e["date"] for e in c["episodes"]]
        require(dates==sorted(dates) and all(dt.date.fromisoformat(d).year==c["year"] for d in dates),"日期顺序或跨年归属错误")
        for e in c["episodes"]:
            k=e["id"]
            for p,field in zip(paths(e),["original_sha256","srt_sha256","txt_sha256"]):
                require(digest((root/p).read_bytes())==e[field],p+" 与登记摘要不符")
            validate_chapters(e,c["groups"])
            v=parse_srt((root/paths(e)[1]).read_bytes())
            validate(v,e["duration"],k)
            require(len(v)==e["cues"] and count_han(v)==e["hanzi"],k+" 数量不符")
            pars=paragraphs(e,root)
            require(len(pars)==e["paragraphs"] and ''.join(x[2] for x in pars).replace(" ","")==join(v).replace(" ",""),k+" 段落内容不符")
            require(all(a[0]<=b[0] for a,b in zip(pars,pars[1:])),k+" 段落时间倒序")
    print("通过校验",len(eps),"期，",sum(x["cues"] for x in eps),"条字幕")


def line_at(pars,sec):
    return pars[max(0,bisect.bisect_right(pars,(sec,float("inf")))-1)][1]


def read_guides(eps,root=ROOT):
    items=json.loads((root/"catalog/guides.json").read_text("utf-8"))
    ids={e['id']:e for e in eps}
    for g in items:
        require(re.fullmatch(r"[a-z-]+",g["slug"]),"听单名称错误")
        for n,t,s in g["items"]:
            require(n in ids and 0<=t<ids[n]["duration"] and s, f"听单条目有误 {n} {t}")
    return items


def markdown(indexes,eps,guides,root=ROOT):
    groups=indexes[-1]["groups"]
    by_id={e["id"]:e for e in eps}
    par={e["id"]:paragraphs(e,root) for e in eps}
    def link(e,t=0,prefix="../"):
        return f"{prefix}{paths(e)[2]}#L{line_at(par[e['id']],t)}"
    files={}
    for c in indexes:
        files[f"transcripts/{c['year']}/README.md"]=year_page(c)
    feed=indexes[-1]["rss"]
    lead=eps[-1]
    y=lead['date'][:4]
    main=[f"# {SHOW}","","一座持续生长的思想博物馆。自由轻松聊科技、人与未来。","",
          f"**[收听最新一期]({SITE})**　·　[思想博物馆]({SITE}index.html#halls)　·　**[五周年特展《乱弹五年，回到未来》]({SITE}five.html)**　·　[搜全文与回听]({SITE}listen.html)","",
          f"[听友共建]({SITE}community.html)　·　[写给十周年的自己]({SITE}five.html#letter)　·　[来信与回音]({SITE}community.html#board)　·　[来访足迹]({SITE}stats.html)　·　[统计接入说明](analytics/README.md)","",
          "　·　".join(f"[乱弹{title}]({SITE}{page}.html)" for page,title in (
              ("stars","星图"),("soundprint","声纹"),("library","书房"),("quotes","金句馆"),("map","人生地图"),("lab","实验室"))),"",f"[节目主页](https://wav.pub/p/pie)　·　[订阅 RSS]({feed})　·　[听单](#跟着一个问题听)　·　[主题](#按兴趣找节目)　·　[历年节目单](#按年份找节目)","",
          f"## 最新一期　{md(name(lead))}","",f"{lead['date']}　·　{clock(lead['duration'])}　·　[边听边读]({listen(lead)})　·　[打开节目页]({lead['homepage']})　·　[读文字稿]({paths(lead)[2]})　·　[查看字幕]({paths(lead)[1]})",""]
    if len(lead["chapters"])>1:
        main+=["　/　".join(f"[{md(t['label'])}]({link(lead,t['start'],'')})" for t in lead["chapters"]),""]

    main+=["首次来听，可以从[第一期](transcripts/2022/1.txt)开始。想离线阅读，可[下载完整资料包]("+REPO+"/archive/refs/heads/main.zip)，解压后双击根目录的 **index.html**。文字和检索可离线使用，回听原音需要联网。","","## 跟着一个问题听","","每份听单选几个相隔数月或数年的片段。点文稿看上下文，点时间回到原音。","","听单 | 从哪里听起","---|---"]
    for g in guides:
        p="guides/"+g["slug"]+".md"
        main.append(f"[{md(g['title'])}]({p}) | {md(g['section'])} · {len(g['items'])} 段")
        lines=[f"# {g['title']}","","[回首页](../README.md)　·　"+g["section"],"",g["desc"],""]
        for k,t,s in g["items"]:
            e=by_id[k]
            lines += [f"### {name(e)}","",s,"",f"{e['date']}　·　[读这段文字]({link(e,t)})　·　[回听 {clock(t)}]({listen(e,t)})　·　[节目页]({e['homepage']})",""]
        lines+=["导读由整理者撰写。点时间可对照文字回听。引用前请核对原音。"]
        files[p]="\n".join(lines)+"\n"
    main+=["","## 按兴趣找节目","","主题 | 涉及期数 | 例如","---|---:|---"]
    for group,label in groups.items():
        hits=[(e,t) for e in eps for t in e['chapters'] if t['group']==group]
        if not hits:continue
        count=len({e["id"] for e,t in hits})
        p="topics/"+group+".md"
        eg="、".join(md(hits[j][1]["label"]) for j in dict.fromkeys([0,len(hits)//2,len(hits)-1]))
        main.append(f"[{label}]({p}) | {count} | {eg}")
        page=[f"# {label}","","[回到首页](../README.md)　·　[全部分类](../README.md#按兴趣找节目)","",
              "点题目读原文，点右栏可对照文稿回听。“整期”按该期主标题归类，话题起点为整理值。",""]
        for y in sorted({e['date'][:4] for e,t in hits},reverse=True):
            page.extend([f"## {y}","","日期 | 期号 | 讨论内容 | 回听","---|---|---|---"])
            for e,t in sorted(hits,key=lambda a:a[0]["date"],reverse=True):
                if not e["date"].startswith(y):continue
                sec=t["start"]
                target=link(e,sec)
                spot="整期" if t.get('kind')=="episode" else clock(sec)
                media=listen(e,sec)
                page.append(f"{e['date'][5:]} | {e['id']} | [{md(t['label'])}]({target}) | [{spot}]({media})")
            page.append("")
        files[p]="\n".join(page)
    main+=["","## 按年份找节目","",
           f"从 {eps[0]['date']} 到 {eps[-1]['date']}，共 **{len(eps)} 期**，其中正片 {sum(e['id'].isdigit() for e in eps)} 期、番外 {sum(e['id'].startswith('X') for e in eps)} 期、周年特别篇 {sum(e['id'].startswith('SP') for e in eps)} 期。另收录 [9 篇早期荐书](books/README.md)。","",
           "年份 | 正片 | 其他节目 | 共计","---|---|---|---:"]
    for c in indexes[::-1]:
        y,rows=c["year"],c["episodes"]
        num=[int(e["id"]) for e in rows if e["id"].isdigit()]
        extras=[name(e) for e in rows if not e["id"].isdigit() and e["id"].startswith('SP')]
        x=sum(e['id'].startswith('X') for e in rows)
        if x: extras.insert(0,f"番外 {x} 期")
        names="、".join(extras) or "—"
        regular=f"第 {min(num)} 至 {max(num)} 期" if len(num)>1 else f"第 {num[0]} 期" if num else "—"
        main.append(f"[{y}](transcripts/{y}/README.md) | {regular} | {names} | {len(rows)}")
    main+=["","## 和我们一起校对","","文字里有机器转写的痕迹，尤其是专名、数字和几个人接话的地方。引用前请听原音。发现错误时，欢迎[告诉我们]("+REPO+"/issues/new?template=correction.md)，写下期号、时间和听到的说法。","",
           "[来源与归档说明](catalog/README.md)　·　[校审记录](review/README.md)　·　[每周更新](CONTRIBUTING.md)","", "Tech-Human-Future　·　Tech, Human, Future",""]
    files["README.md"]="\n".join(main)
    return files


def latest_wave(episode, cues):
    """按字幕起点统计每分钟条数。末尾超出标称时长的字幕算在最后一分钟。"""
    minutes = [0] * ((episode["duration"] + 59) // 60)
    for start, _, _ in cues:
        minutes[min(start // 60000, len(minutes) - 1)] += 1
    data = {"n": episode["id"], "minutes": minutes}
    return b"window.PIE.wave=" + encode(data).rstrip() + b";\n"


def web_files(indexes,eps,guides,root=ROOT):
    meta=[]
    months=collections.defaultdict(dict)
    for e in eps:
        n=e['id']
        v=parse_srt((root/paths(e)[1]).read_bytes())
        pars=paragraphs(e,root)
        offsets=[]
        i=0
        for sec,_,txt in pars:
            offsets.append(i)
            target=txt.replace(" ","")
            got=""
            while i<len(v) and len(got)<len(target):
                got+=v[i][2].replace(" ","")
                i+=1
            require(got==target and v[offsets[-1]][0]//1000==sec,"段落时间有误 "+n)
        require(i==len(v),"段落尾部缺失 "+n)
        months[e['date'][:7]][n]=[v,offsets]
        meta.append(dict(n=n,date=e['date'],title=e['title'],full=e['label'],d=e['duration'],
                         homepage=e['homepage'],audio=e['audio'],github=e.get('source_url') or "",
                         note=e.get("source_note") or ("GitHub 字幕整理" if e['source_url'] else "节目原音补转"),
                         ch=[[t['start'],t['label'],t['group']] for t in e['chapters']],
                         file=re.sub(r'[^a-zA-Z0-9\u3400-\u9fff._-]+','_',e['date']+'_'+e['label']),
                         lines=[row[1] for row in pars]))
    reg=dict(episodes=meta,guides=guides,groups=indexes[-1]["groups"],rss=indexes[-1]["rss"],
             total=sum(e['cues'] for e in eps),repo=REPO,site=SITE)
    yield "assets/catalog.js",b"window.PIE="+encode(reg).rstrip()+b";\n"
    latest = eps[-1]
    yield "assets/latest-wave.js", latest_wave(latest, months[latest["date"][:7]][latest["id"]][0])
    for month,data in sorted(months.items()):
        yield f"assets/text/{month}.js",b"PIE.register("+encode(data).rstrip()+b");\n"


def write_once(path,data,check):
    if isinstance(data,str):data=data.encode("utf-8")
    if path.exists() and path.read_bytes()==data:return
    require(not check,"生成结果未同步 "+str(path))
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(data)


def rebuild(root=ROOT,check=False):
    indexes=read_index(root)
    eps=all_rows(indexes)
    audit(indexes,root)
    guides=read_guides(eps,root)
    for name,content in markdown(indexes,eps,guides,root).items():
        write_once(root/name,content,check)
    for name,content in web_files(indexes,eps,guides,root):
        write_once(root/name,content,check)
    if (root/"catalog/star-terms.json").exists():
        if __package__:
            from . import stars
        else:
            import stars
        for name, content in stars.generate(root, eps, paragraphs, encode, require):
            write_once(root/name, content, check)
    print("门户和索引已核对")


def search(terms,year=None,limit=10,root=ROOT):
    norm=lambda s:re.sub(r"[\W_]+","",unicodedata.normalize("NFKC",s).casefold())
    ct=0
    for e in all_rows(read_index(root))[::-1]:
        if year and not e["date"].startswith(year):continue
        for sec,line,txt in paragraphs(e,root):
            if all(norm(t) in norm(txt) for t in terms):
                print(f"{e['date']} {e['label']} {clock(sec)}\n{txt}\n{REPO}/blob/main/{paths(e)[2]}#L{line}\n{e['audio']}#t={sec}\n")
                ct+=1
                if ct>=limit:return
    if not ct:print("没有匹配的段落")


def add(meta,srt,root=ROOT):
    """Validate a new episode in isolation before adding any files."""
    d=json.loads(Path(meta).read_text("utf-8-sig"))
    indexes=read_index(root)
    eps=all_rows(indexes)
    k=str(d["id"])
    require(not any(x["id"]==k for x in eps),"期号已存在，不能重复导入")
    require(not any(x["homepage"]==d["homepage"] or x["audio"]==d["audio"] for x in eps),"节目页或音频已存在")
    chapters=d.get("chapters") or [dict(start=0,label=d["title"],group=d["group"],kind="episode")]
    e,txt,sub,edits=metadata(k,d["title"],d["date"],d["homepage"],d["audio"],d.get("duration"),
                               d.get("source_url"),chapters,Path(srt).read_bytes(),d.get("label"))
    require(not any(x["srt_sha256"]==e["srt_sha256"] or x["original_sha256"]==e["original_sha256"] for x in eps),"字幕与已有节目重复")
    if not d.get("duration"):e["duration_basis"]="srt"
    y=int(e["date"][:4])
    year=next((c for c in indexes if c["year"]==y),None)
    if not year:year={**indexes[-1],"year":y,"episodes":[]}
    validate_chapters(e,year["groups"])
    require(all(not (root/p).exists() for p in paths(e)), "同名文件已存在")
    year["episodes"].append(e)
    year["episodes"].sort(key=lambda t:t["date"])
    for p,b in zip(paths(e),[Path(srt).read_bytes(),sub,txt]):
        write_once(root/p,b,False)
    write_once(root/f"catalog/{y}.json",encode(year,True),False)
    if edits:write_once(root/f"review/{y}-{k}.json",encode(edits,True),False)
    rebuild(root)


def main():
    p=argparse.ArgumentParser(description="后互联网时代的乱弹 · 字幕与听众门户")
    cmd=p.add_subparsers(dest="command",required=True)
    cmd.add_parser("build")
    cmd.add_parser("check")
    f=cmd.add_parser("search")
    f.add_argument("terms",nargs="+")
    f.add_argument("--year")
    f.add_argument("--limit",type=int,default=10)
    a=cmd.add_parser("add")
    a.add_argument("meta")
    a.add_argument("srt")
    args=p.parse_args()
    if args.command=="add":add(args.meta,args.srt)
    elif args.command=="search":search(args.terms,args.year,args.limit)
    else:rebuild(check=args.command=="check")


if __name__=="__main__":
    try:main()
    except (OSError,ValueError,KeyError,IndexError) as err:sys.exit(f"未完成：{err}")
