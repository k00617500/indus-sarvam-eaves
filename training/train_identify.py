"""Trains the language identifier that runs inside eaves, on the device.

Method: multinomial Naive Bayes over character 1 to 4-grams and whole words, one model per writing system.
Data (kept in training/data, not in the repo):
  - Universal Declaration of Human Rights, from the npm package `udhr`
  - Kaggle "Language Identification dataset", 22 languages, 1,000 paragraphs each
  - Bible translations from https://github.com/BibleNLP/ebible
  - training/spoken.txt, everyday sentences written by hand
Every fifth passage is held out and cut into short pieces for the test.

    python training/train_identify.py
"""
import collections, csv, glob, html, json, math, os, random, re, unicodedata
import numpy as np

here = os.path.dirname(os.path.abspath(__file__))
data = os.path.join(here, 'data')
random.seed(7)
UDHR = {'tl': ['tgl'], 'ceb': ['ceb'], 'hil': ['hil'], 'ilo': ['ilo'], 'en': ['eng'], 'es': ['spa'], 'fr': ['fra'], 'pt': ['por_PT', 'por_BR'], 'it': ['ita'],
        'de': ['deu_1996'], 'nl': ['nld'], 'sv': ['swe'], 'pl': ['pol'], 'fi': ['fin'], 'id': ['ind'], 'ms': ['zlm_latn', 'zsm', 'mly_latn', 'zlm'], 'vi': ['vie'], 'tr': ['tur'],
        'sw': ['swh'], 'ha': ['hau_NG', 'hau_NE'], 'pcm': ['pcm'], 'ru': ['rus'], 'uk': ['ukr'], 'ar': ['arb'], 'fa': ['pes_1'], 'ur-IN': ['urd'], 'pnb': ['pnb'],
        'hi-IN': ['hin'], 'mr-IN': ['mar'], 'mai-IN': ['mai'], 'bho': ['bho'], 'bn-IN': ['ben'], 'as-IN': ['asm']}
BIBLE = {'tl': 'tgl-tglulb', 'ceb': 'ceb-cebulb', 'ilo': 'ilo-iloulb', 'en': 'eng-eng_web', 'es': 'spa-spaRV1909', 'fr': 'fra-frasbl', 'pt': 'por-porblt', 'it': 'ita-ita1885',
         'de': 'deu-deu1912', 'nl': 'nld-nld1939', 'sv': 'swe-swe', 'pl': 'pol-polubg', 'id': 'ind-indags', 'vi': 'vie-vieovcb', 'tr': 'tur-turytc', 'sw': 'swh-swhonen',
         'ha': 'hau-hauulb', 'uk': 'ukr-ukronpu', 'fa': 'pes-pesOPV', 'ur-IN': 'urd-urdgvu', 'hi-IN': 'hin-hincv', 'mr-IN': 'mar-mar', 'as-IN': 'asm-asmfb'}
KAGGLE = {'Swedish': 'sv', 'Dutch': 'nl', 'Turkish': 'tr', 'Urdu': 'ur-IN', 'Indonesian': 'id', 'Portugese': 'pt', 'French': 'fr', 'Hindi': 'hi-IN', 'Spanish': 'es',
          'Persian': 'fa', 'Russian': 'ru', 'English': 'en', 'Arabic': 'ar'}
SCRIPT = {'ru': 'Cyrillic', 'uk': 'Cyrillic', 'ar': 'Arabic', 'fa': 'Arabic', 'ur-IN': 'Arabic', 'pnb': 'Arabic', 'hi-IN': 'Devanagari', 'mr-IN': 'Devanagari',
          'mai-IN': 'Devanagari', 'bho': 'Devanagari', 'bn-IN': 'Bengali', 'as-IN': 'Bengali'}


def clean(text):
    """Must stay identical to src/core/identify.ts."""
    text = unicodedata.normalize('NFC', text).lower()
    return ' ' + ' '.join(re.sub(r"[^\w\s]|[\d_]", lambda m: m[0] if unicodedata.category(m[0]) in ('Mn', 'Mc') else ' ', text).split()) + ' '


def grams(text):
    t = clean(text)
    out = ['=' + w for w in t.split()]
    for n in range(1, 5):
        out += [t[i:i + n] for i in range(len(t) - n + 1) if t[i:i + n] != ' ']
    return out


sources = collections.defaultdict(lambda: collections.defaultdict(list))
for lang, names in UDHR.items():
    for n in names:
        path = os.path.join(data, 'udhr', n + '.html')
        if os.path.exists(path):
            raw = open(path, encoding='utf-8').read()
            sources[lang]['udhr'] += [html.unescape(re.sub('<[^>]+>', ' ', p)).strip() for p in re.findall(r'<(?:p|li|h\d)[^>]*>(.*?)(?=<)', raw, re.S) if len(p) > 20]
for lang, n in BIBLE.items():
    path = os.path.join(data, 'bible', n + '.txt')
    if os.path.exists(path):
        lines = [l.strip() for l in open(path, encoding='utf-8') if len(l.strip()) > 30 and '<range>' not in l]
        sources[lang]['bible'] = random.sample(lines, min(5000, len(lines)))
for row in csv.reader(open(os.path.join(data, 'kaggle.csv'), encoding='utf-8')):
    if row[-1] in KAGGLE:
        sources[KAGGLE[row[-1]]]['kaggle'].append(row[0])
for line in open(os.path.join(here, 'spoken.txt'), encoding='utf-8'):
    if '|' in line and line[0] != '#':
        lang, text = line.strip().split('|', 1)
        sources[lang]['spoken'].append(text)

train, test = collections.defaultdict(dict), []
for lang, groups in sources.items():
    for name, rows in groups.items():
        rows = [r for r in rows if r]
        held = [] if name == 'spoken' else rows[::5]
        train[lang][name] = [r for i, r in enumerate(rows) if name == 'spoken' or i % 5]
        for r in random.sample(held, min(60, len(held))):
            words = r.split()
            at = random.randrange(max(1, len(words) - 7))
            test.append((lang, name, ' '.join(words[at:at + 8])))
langs = sorted(train)
families = collections.defaultdict(list)
for l in langs:
    families[SCRIPT.get(l, 'Latin')].append(l)
print(len(langs), 'languages', {k: len(v) for k, v in families.items()})

model = {}
for family, members in families.items():
    if len(members) < 2:
        continue
    share = []
    for l in members:
        total, weight = collections.Counter(), 0
        for name, rows in train[l].items():
            c = collections.Counter()
            for r in rows:
                c.update(grams(r))
            size, w = sum(c.values()), 2 if name == 'spoken' else 1
            weight += w
            for g, n in c.items():
                total[g] += w * n / size
        share.append({g: n / weight for g, n in total.items()})
    vocab = set()
    for s in share:
        words = sorted((g for g in s if g[0] == '='), key=lambda g: -s[g])[:260]
        chars = sorted((g for g in s if g[0] != '='), key=lambda g: -s[g])[:420]
        vocab.update(words + chars)
    vocab = sorted(vocab)
    w = np.array([[math.log(s.get(g, 0) + 2e-6) for g in vocab] for s in share])
    w -= w.mean(0)
    scale = np.abs(w).max() / 127
    model[family] = dict(langs=members, vocab=vocab, scale=round(float(scale), 6), weights=np.round(w / scale).astype(int))


def guess(text, family):
    m = model[family]
    index = m.setdefault('index', {g: i for i, g in enumerate(m['vocab'])})
    ids = [index[g] for g in grams(text) if g in index]
    return m['langs'][int(m['weights'][:, ids].sum(1).argmax())]


def report(rows):
    ok, wrong = collections.Counter(), collections.Counter()
    n = collections.Counter(l for l, _, _ in rows)
    for l, _, s in rows:
        g = guess(s, SCRIPT.get(l, 'Latin'))
        ok[l] += g == l
        if g != l:
            wrong[l + ' as ' + g] += 1
    return dict(pieces=len(rows), accuracy=round(sum(ok.values()) / len(rows), 4), recall={l: round(ok[l] / n[l], 3) for l in sorted(n)}, mixed=wrong.most_common(8))


metrics = dict(languages=langs, words_per_piece=8, **report(test))
print(json.dumps(metrics, ensure_ascii=False, indent=1))
for s in ['Kumusta ako si Ana galing ako sa visayas ako ay 21 years old na sa ngayon', 'kamusta ka', 'magandang umaga po', 'maayong buntag', 'naimbag a bigat', 'maayong aga', 'thank you very much', 'salamat gid',
          'where is the market', 'terima kasih', 'gracias por todo', 'my name is John and I live here', 'unsa imong ngalan', 'ano ang pangalan mo', 'ano ang ngalan mo palihog', 'ania ti naganmo']:
    print(guess(s, 'Latin'), '|', s)
out = {f: dict(langs=m['langs'], scale=m['scale'], vocab='\t'.join(m['vocab']),
               weights=[''.join(chr(int(v) + 160) for v in row) for row in m['weights']]) for f, m in model.items()}
with open(os.path.join(here, '..', 'src', 'content', 'identify.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False)
with open(os.path.join(here, 'identify-metrics.json'), 'w', encoding='utf-8') as f:
    json.dump(metrics, f, ensure_ascii=False, indent=1)
