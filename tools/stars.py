"""Build the listener's atlas from the same timed paragraphs as listen.html."""
import collections
import json
import re
import unicodedata


def normalize(text):
    return unicodedata.normalize("NFKC", text).lower().replace("\u200b", "").replace("幺", "么")


def compile_terms(terms):
    # A literal prefix buckets candidate expressions. Always test the original
    # expression (including lookarounds) against the whole paragraph.
    by_prefix = collections.defaultdict(set)
    rx = []
    for key, (_, _, pattern) in enumerate(terms):
        rx.append(re.compile(pattern))
        for part in re.split(r"\|(?![^()]*\))", pattern):
            part = re.sub(r"^\(\?<![^)]*\)", "", part)
            prefix = re.match("[a-z0-9一-龥]+", part)
            if not prefix:
                raise ValueError("词条需以字面量开头 " + part)
            by_prefix[prefix[0][:2]].add(key)
    return by_prefix, {x for x in by_prefix if len(x) == 1}, rx


def matches(text, compiled, forms):
    by_prefix, single, rx = compiled
    text = normalize(text)
    candidates = set()
    for c in single.intersection(text):
        candidates.update(by_prefix[c])
    for i in range(len(text)-1):
        candidates.update(by_prefix.get(text[i:i+2], ()))
    spans, blocked, ids = [], [], []
    for k in sorted(candidates):
        m = rx[k].search(text)
        if m:
            # A nested match ("开源" inside "开源社区") does not justify an edge.
            for other, start, end in spans:
                if start < m.end() and m.start() < end:
                    blocked.append([other, k])
            spans.append((k, *m.span()))
            forms[k][m[0]] += 1
            ids.append(k)
    if blocked:
        ids.append(blocked)
    return ids


def generate(root, episodes, paragraphs, encode, require):
    def read(label):
        return json.loads((root/f"catalog/star-{label}.json").read_text("utf-8"))

    terms, questions, trails = map(read, ("terms", "questions", "trails"))
    names = {name for name, _, _ in terms}
    require(len(names) == len(terms), "星图词目重复")
    lengths = {ep["id"]: ep["duration"] for ep in episodes}

    def check(id_, sec, label):
        require(id_ in lengths and type(sec) is int and 0 <= sec < lengths[id_] and label,
                f"星图位置错误 {id_} / {sec}")

    for q in questions:
        check(*q)
    require(len({q[0] for q in questions}) == len(questions), "星图提问重复")
    for route in trails:
        require(2 <= len(route["stops"]) <= 8 and set(route["terms"]) <= names, "跨期线索无效")
        for id_, sec, label, note in route["stops"]:
            check(id_, sec, label and note)
        if route.get("fruit"):
            title, text, id_, sec = route["fruit"]
            check(id_, sec, title and text)

    compiled = compile_terms(terms)
    forms = [collections.Counter() for _ in terms]
    years = collections.defaultdict(dict)
    for ep in episodes:
        rows = years[ep["date"][:4]][ep["id"]] = []
        for sec, _, txt in paragraphs(ep, root):
            hits = matches(txt, compiled, forms)
            if hits:
                check(ep["id"], sec, True)
                rows.append([sec, *hits])

    for year, data in sorted(years.items()):
        yield f"assets/stars/{year}.js", b"PIE.sky.parts[" + year.encode() + b"]=" + encode(data).rstrip() + b";\n"

    groups = list(dict.fromkeys(c for _, c, _ in terms))
    meta = dict(
        groups=groups, questions=questions, trails=trails, years=sorted(years), parts={},
        terms=[[name, groups.index(c), sorted(freq, key=lambda x: (-freq[x], x))[:8]]
               for (name, c, _), freq in zip(terms, forms)]
    )
    yield "assets/stars/index.js", b"PIE.sky=" + encode(meta).rstrip() + b";\n"

    # The data portrait reuses the exact paragraph index above. Title matches
    # are independent of body counts and use the same normalization and aliases.
    facts = {}
    for ep in episodes:
        label = normalize(ep["title"])
        title_terms = [i for i, pattern in enumerate(compiled[2]) if pattern.search(label)]
        facts[ep["id"]] = [ep["hanzi"], ep["cues"], ep.get("duration_basis") == "srt", title_terms]
    yield "assets/sound-facts.js", b"PIE.facts=" + encode(facts).rstrip() + b";\n"
