"""Trains the small language identifier eaves runs on the device.

Data: WiLI-2018 (Thoma, 2018), 500 training and 500 test paragraphs for each language, from Wikipedia.
https://huggingface.co/datasets/MartinThoma/wili_2018
Method: multinomial Naive Bayes over hashed character 1 to 4-grams.

    pip install numpy pyarrow
    python training/train_language.py
"""
import base64, json, os, re, sys, urllib.request
import numpy as np
import pyarrow.parquet as pq

URL = 'https://huggingface.co/api/datasets/MartinThoma/wili_2018/parquet/WiLI-2018%20dataset/{}/0.parquet'
CODES = dict(hin='hi-IN', ben='bn-IN', tam='ta-IN', tel='te-IN', mar='mr-IN', guj='gu-IN', kan='kn-IN', mal='ml-IN', pan='pa-IN', ori='od-IN',
             asm='as-IN', nep='ne-IN', san='sa-IN', urd='ur-IN', mai='mai-IN', gom='kok-IN', kok='kok-IN', snd='sd-IN',
             eng='en', spa='es', fra='fr', deu='de', por='pt', ita='it', rus='ru', jpn='ja', zho='zh', kor='ko', ara='ar', ind='id', vie='vi',
             tur='tr', fas='fa', tha='th', swa='sw', tgl='tl', pol='pl', nld='nl', ukr='uk')
BITS, TOP = 13, 4
here = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else '.'


def load(split):
    path = os.path.join(here, 'data', split + '.parquet')
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        urllib.request.urlretrieve(URL.format(split), path)
    table = pq.read_table(path)
    meta = json.loads((table.schema.metadata or {}).get(b'huggingface', b'{}'))
    names = meta.get('info', {}).get('features', {}).get('label', {}).get('names')
    if not names:
        sys.exit('The label names are missing from the file.')
    return [(CODES[names[l]], s) for l, s in zip(table['label'].to_pylist(), table['sentence'].to_pylist()) if names[l] in CODES]


def clean(text):
    return ' ' + re.sub(r'\s+', ' ', re.sub(r'[0-9.,;:!?()\[\]{}"“”‘’\'«»/\\|*_=+<>#@%&^~`।॥-]', ' ', text.lower())).strip() + ' '


def buckets(text):
    """Must stay identical to src/core/identify.ts."""
    c = np.array([ord(x) for x in clean(text)], dtype=np.uint64)
    out, h = [], np.zeros(len(c), dtype=np.uint64)
    for n in range(1, TOP + 1):
        if len(c) < n:
            break
        h = (h[:len(c) - n + 1] * np.uint64(31) + c[n - 1:] + np.uint64(n)) & np.uint64(0xFFFFFFFF)
        mixed = ((h ^ (h >> np.uint64(15))) * np.uint64(2654435761)) & np.uint64(0xFFFFFFFF)
        out.append(mixed >> np.uint64(32 - BITS))
    return np.concatenate(out).astype(np.int64)


train, test = load('train'), load('test')
langs = sorted({l for l, _ in train})
at = {l: i for i, l in enumerate(langs)}
print(len(langs), 'languages,', len(train), 'training and', len(test), 'test paragraphs')
counts = np.zeros((len(langs), 1 << BITS))
for l, s in train:
    counts[at[l]] += np.bincount(buckets(s), minlength=1 << BITS)
weights = np.log((counts + .05) / (counts + .05).sum(1, keepdims=True))
weights -= weights.mean(0, keepdims=True)
scale = float(np.abs(weights).max() / 127)
small = np.round(weights / scale).astype(np.int8)


def accuracy(size, title):
    hits, confusion = 0, np.zeros((len(langs), len(langs)), int)
    for l, s in test:
        piece = s if size is None else s[:size].rsplit(' ', 1)[0] or s[:size]
        best = int(small[:, buckets(piece)].astype(np.int64).sum(1).argmax())
        confusion[at[l], best] += 1
        hits += best == at[l]
    recall = confusion.diagonal() / confusion.sum(1)
    pairs = [(int(confusion[i, j]), langs[i], langs[j]) for i in range(len(langs)) for j in range(len(langs)) if i != j]
    wrong = sorted(pairs, reverse=True)[:6]
    print(title, f'{hits / len(test):.4f}', 'weakest:', sorted(zip(recall.round(3).tolist(), langs))[:5], 'mixed up:', wrong)
    return dict(accuracy=round(hits / len(test), 4), recall={l: round(float(r), 3) for l, r in zip(langs, recall)}, mixed=wrong)


metrics = dict(data='WiLI-2018', languages=len(langs), train=len(train), test=len(test),
               paragraph=accuracy(None, 'paragraph'), short=accuracy(40, 'first 40 letters'))
content = os.path.join(here, '..', 'src', 'content')
target = content if os.path.isdir(content) else here
with open(os.path.join(target, 'language-model.json'), 'w') as f:
    json.dump(dict(langs=langs, scale=scale, bits=BITS, top=TOP, weights=base64.b64encode(small.tobytes()).decode()), f)
with open(os.path.join(here, 'metrics.json'), 'w', encoding='utf-8') as f:
    json.dump(metrics, f, indent=1, ensure_ascii=False)
