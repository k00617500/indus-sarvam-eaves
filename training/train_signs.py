"""Train the sign letter recogniser used on the Signs page.

Data: ASLNow! fingerspelling (MIT), hand landmarks from several volunteers.
  git clone --depth 1 https://huggingface.co/datasets/sid220/asl-now-fingerspelling
Run:  python training/train_signs.py path/to/asl-now-fingerspelling
Out:  src/content/signModel.json (weights and one typical hand per letter), training/signs-metrics.json

The data does not say who made which sample, so the same person can be in both the training and the test part.
Real use with a new hand will score lower than these numbers.
J and Z are drawn in the air. One still hand cannot show them, so they are left out of the camera check.
"""
import glob, json, os, sys
import numpy as np
from sklearn.model_selection import StratifiedKFold
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import confusion_matrix, f1_score

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LETTERS = 'ABCDEFGHIKLMNOPQRSTUVWXY'
ASPECT = 1.5  # Width over height. The files leave it out; hand proportions vary least between 1.33 and 1.78.
rng = np.random.default_rng(7)

def load(folder):
    x, y = [], []
    for i, letter in enumerate(LETTERS):
        for path in sorted(glob.glob(os.path.join(folder, letter, '*.json'))):
            hand = json.load(open(path))
            if len(hand) == 21:
                x.append([[p['x'], p['y'], p['z']] for p in hand]); y.append(i)
    return np.array(x), np.array(y)

def shape(hands, aspect=ASPECT):
    """Wrist at zero, longest reach at one. The same steps are in src/core/signs.ts."""
    a = np.broadcast_to(np.asarray(aspect, float), len(hands))[:, None]
    p = hands.copy(); p[:, :, 0] *= a; p[:, :, 2] *= a
    p -= p[:, :1]
    return p / np.linalg.norm(p[:, :, :2], axis=2).max(1)[:, None, None]

def more(hands, y, times=10):
    """Both hands, other cameras, small tilts and a little shake."""
    out, labels = [], []
    for k in range(times):
        p = shape(hands, rng.uniform(1.3, 1.8, len(hands)))
        if k % 2: p[:, :, 0] *= -1
        t = rng.normal(0, .14, len(p)); c, s = np.cos(t)[:, None], np.sin(t)[:, None]
        x, yy = p[:, :, 0].copy(), p[:, :, 1].copy()
        p[:, :, 0], p[:, :, 1] = c * x - s * yy, s * x + c * yy
        p += rng.normal(0, .012, p.shape); p -= p[:, :1]
        out.append(p / np.linalg.norm(p[:, :, :2], axis=2).max(1)[:, None, None]); labels.append(y)
    return np.concatenate(out).reshape(-1, 63), np.concatenate(labels)

MODELS = {
    'nearest neighbours': lambda: KNeighborsClassifier(5),
    'logistic regression': lambda: LogisticRegression(max_iter=600, C=3),
    'small neural network': lambda: MLPClassifier((96,), alpha=3e-3, max_iter=60, early_stopping=False, random_state=7),
}

def main(folder):
    x, y = load(folder)
    print(len(x), 'hands,', len(LETTERS), 'letters')
    scores, guess, sure = {}, None, None
    for name, make in MODELS.items():
        pred, top = np.zeros_like(y), np.zeros(len(y))
        for train, test in StratifiedKFold(5, shuffle=True, random_state=7).split(x, y):
            m = make().fit(*more(x[train], y[train]))
            p = m.predict_proba(shape(x[test]).reshape(-1, 63))
            pred[test], top[test] = p.argmax(1), p.max(1)
        scores[name] = {'accuracy': round(float((pred == y).mean()), 4), 'macroF1': round(float(f1_score(y, pred, average='macro')), 4)}
        print(name, scores[name])
        guess, sure = pred, top
    # The network is the one shipped, so its mistakes are the ones reported.
    m = confusion_matrix(y, guess)
    worst = sorted(((int(m[i, j]), LETTERS[i], LETTERS[j]) for i in range(24) for j in range(24) if i != j and m[i, j]), reverse=True)[:8]
    gates = {str(g): {'answered': round(float((sure >= g).mean()), 3), 'right': round(float((guess == y)[sure >= g].mean()), 4)} for g in (.5, .7, .8, .9)}
    recall = {LETTERS[i]: round(float(m[i, i] / m[i].sum()), 3) for i in range(24)}
    print(worst, gates)

    final = MODELS['small neural network']().fit(*more(x, y, 16))
    flat = shape(x).copy()
    typical = {}
    for i, letter in enumerate(LETTERS):
        own = flat[y == i]
        # Turn left hands into right ones: keep the way round that most samples share.
        far = lambda a, b: np.linalg.norm(a - b, axis=(1, 2))
        mirrored = own * [-1, 1, 1]
        cost = [np.median(np.minimum(far(own, h), far(mirrored, h))) for h in own]
        typical[letter] = own[int(np.argmin(cost))].round(3).tolist()
    r = lambda a: np.round(a, 4).tolist()
    json.dump({'letters': LETTERS, 'w1': r(final.coefs_[0]), 'b1': r(final.intercepts_[0]), 'w2': r(final.coefs_[1]), 'b2': r(final.intercepts_[1]), 'typical': typical},
              open(os.path.join(ROOT, 'src/content/signModel.json'), 'w'), separators=(',', ':'))
    json.dump({'dataset': 'ASLNow! fingerspelling (MIT)', 'hands': len(x), 'letters': LETTERS, 'test': '5 parts, each tested once',
               'warning': 'The data does not name its volunteers, so the same person can be in training and test. Expect less with a new hand.',
               'models': scores, 'shipped': 'small neural network', 'whenSure': gates, 'recall': recall,
               'mixUps': [{'signed': a, 'read': b, 'times': n} for n, a, b in worst]}, open(os.path.join(ROOT, 'training/signs-metrics.json'), 'w'), indent=1)

if __name__ == '__main__':
    main(sys.argv[1])
