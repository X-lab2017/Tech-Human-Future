"""PIE episode archive and listening portal. Python 3.10+, standard library only."""
from __future__ import annotations

import argparse
import bisect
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


def md(value):
    return re.sub(r"([\\\x60|*_\[\]<>])", r"\\\1", str(value))


def read_index(root=ROOT):
    indexes = [json.loads(x.read_text("utf-8")) for x in sorted((root / "catalog").glob("[0-9][0-9][0-9][0-9].json"))]
    require(indexes, "缺少年度目录")
    return indexes


def listen(e, sec=0):
    return f"{SITE}listen.html?ep={e['id']}&t={int(sec)}"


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
    return (f"data/originals/{y}/{k}.srt",f"data/subtitles/{y}/{k}.srt",f"data/transcripts/{y}/{k}.txt")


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
            v, offsets = timed_rows(e, root)
            validate(v,e["duration"],k)
            require(len(v)==e["cues"] and count_han(v)==e["hanzi"],k+" 数量不符")
            require(len(offsets) == e["paragraphs"], k+" 段落数不符")
    print("通过校验",len(eps),"期，",sum(x["cues"] for x in eps),"条字幕")


def read_guides(eps,root=ROOT):
    items=json.loads((root/"catalog/guides.json").read_text("utf-8"))
    ids={e['id']:e for e in eps}
    for g in items:
        require(re.fullmatch(r"[a-z-]+",g["slug"]),"听单名称错误")
        for n,t,s in g["items"]:
            require(n in ids and 0<=t<ids[n]["duration"] and s, f"听单条目有误 {n} {t}")
    return items


def readme(eps, root=ROOT):
    """Update one line. All other contributor-facing copy stays hand-editable."""
    start, end = "<!-- latest:start -->", "<!-- latest:end -->"
    path = root / "README.md"
    text = path.read_text("utf-8") if path.exists() else f"# {SHOW}\n\n{start}\n{end}\n"
    require(text.count(start) == text.count(end) == 1 and text.index(start) < text.index(end),
            "README.md 缺少或重复了最新一期标记")
    latest = eps[-1]
    line = (f"最新一期　[{md(latest['label'])}]({listen(latest)})　·　{latest['date']}　·　"
            f"{clock(latest['duration'])}　·　[全部 {len(eps)} 期]({SITE}index.html#archive)")
    return text.partition(start)[0] + start + "\n" + line + "\n" + end + text.partition(end)[2]


def latest_wave(episode, cues):
    """按字幕起点统计每分钟条数。末尾超出标称时长的字幕算在最后一分钟。"""
    minutes = [0] * ((episode["duration"] + 59) // 60)
    for start, _, _ in cues:
        minutes[min(start // 60000, len(minutes) - 1)] += 1
    data = {"n": episode["id"], "minutes": minutes}
    return b"window.PIE.wave=" + encode(data).rstrip() + b";\n"


def timed_rows(e, root=ROOT):
    """Match each paragraph to its first cue without maintaining a second web archive."""
    cues = parse_srt((root / paths(e)[1]).read_bytes())
    offsets = []
    i = 0
    for sec, _, txt in paragraphs(e, root):
        offsets.append(i)
        target = txt.replace(" ", "")
        got = ""
        while i < len(cues) and len(got) < len(target):
            got += cues[i][2].replace(" ", "")
            i += 1
        require(got == target and cues[offsets[-1]][0] // 1000 == sec,
                "段落时间有误 " + e["id"])
    require(i == len(cues), "段落尾部缺失 " + e["id"])
    return cues, offsets


def web_files(indexes, eps, guides, root=ROOT):
    meta = []
    for e in eps:
        meta.append(dict(n=e["id"], date=e["date"], title=e["title"], full=e["label"],
                         d=e["duration"], homepage=e["homepage"], audio=e["audio"],
                         ch=[[t["start"], t["label"], t["group"]] for t in e["chapters"]],
                         lines=[row[1] for row in paragraphs(e, root)]))
    reg = dict(episodes=meta, guides=guides, groups=indexes[-1]["groups"], rss=indexes[-1]["rss"],
               total=sum(e["cues"] for e in eps), repo=REPO, site=SITE)
    yield "assets/catalog.js", b"window.PIE=" + encode(reg).rstrip() + b";\n"
    latest = eps[-1]
    yield "assets/latest-wave.js", latest_wave(latest, parse_srt((root / paths(latest)[1]).read_bytes()))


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
    write_once(root / "README.md", readme(eps, root), check)
    for name,content in web_files(indexes,eps,guides,root):
        write_once(root / "site" / name, content, check)
    if (root/"catalog/star-terms.json").exists():
        if __package__:
            from . import stars
        else:
            import stars
        for name, content in stars.generate(root, eps, paragraphs, encode, require):
            write_once(root / 'site' / name, content, check)
    print("门户和索引已核对")


def info(number=None, root=ROOT):
    """Small JSON entry point for agents. The annual catalog is authoritative."""
    rows = all_rows(read_index(root))
    e = rows[-1] if number is None else next((r for r in rows if r["id"] == str(number).upper()), None)
    require(e is not None, f"找不到期号 {number}")
    return dict(id=e["id"], title=e["title"], date=e["date"], duration=e["duration"],
                listen=listen(e), homepage=e["homepage"], catalog=f"catalog/{e['date'][:4]}.json",
                files=dict(zip(("original", "subtitles", "transcript"), paths(e))),
                chapters=[dict(start=c["start"], label=c["label"], listen=listen(e, c["start"]))
                          for c in e["chapters"]])


def search(terms, year=None, limit=10, root=ROOT, *, context=False):
    def norm(value):
        return re.sub(r"[\W_]+", "", unicodedata.normalize("NFKC", value).casefold())
    words = [norm(word) for word in terms]
    require(words and all(words) and limit > 0, "请输入关键词和正数上限")
    hits = []
    for e in reversed(all_rows(read_index(root))):
        if year and not e["date"].startswith(year):
            continue
        for sec, _, txt in paragraphs(e, root):
            text = norm(txt)
            if all(word in text for word in words):
                hit = dict(id=e["id"], title=e["title"], date=e["date"], start=sec, listen=listen(e, sec))
                if context:
                    hit["context"] = txt
                hits.append(hit)
                if len(hits) == limit:
                    return hits
    return hits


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
    if edits:write_once(root/f"data/review/{y}-{k}.json",encode(edits,True),False)
    rebuild(root)


def main():
    p=argparse.ArgumentParser(description="后互联网时代的乱弹 · 字幕与听众门户")
    cmd=p.add_subparsers(dest="command",required=True)
    cmd.add_parser("build", help="更新 README 最新一期与官网数据索引")
    cmd.add_parser("check", help="核对原件、文稿、时间和索引")
    i=cmd.add_parser("info", help="以 JSON 查看某期的资料和回听位置，默认最新一期")
    i.add_argument("id", nargs="?")
    f=cmd.add_parser("search", help="查找同时提及指定关键词的回听位置")
    f.add_argument("terms",nargs="+")
    f.add_argument("--year")
    f.add_argument("--limit",type=int,default=10)
    mode=f.add_mutually_exclusive_group()
    mode.add_argument("--json",action="store_true",help="只输出 JSON 定位结果")
    mode.add_argument("--context",action="store_true",help="本地校审时附命中段落")
    a=cmd.add_parser("add", help="导入一集的 JSON 元数据及 SRT 字幕")
    a.add_argument("meta")
    a.add_argument("srt")
    args=p.parse_args()
    if args.command=="add":add(args.meta,args.srt)
    elif args.command=="info":
        print(json.dumps(info(args.id), ensure_ascii=False, indent=2))
    elif args.command=="search":
        hits = search(args.terms, args.year, args.limit, context=args.context)
        if args.json:
            print(json.dumps(hits, ensure_ascii=False, indent=2))
        elif not hits:
            print("没有匹配的时间点")
        else:
            for hit in hits:
                print(f"{hit['date']}  {hit['id']}  {hit['title']}  {clock(hit['start'])}  {hit['listen']}")
                if args.context:
                    print(hit["context"])
    else:rebuild(check=args.command=="check")


if __name__=="__main__":
    try:main()
    except (OSError,ValueError,KeyError,IndexError) as err:sys.exit(f"未完成：{err}")
