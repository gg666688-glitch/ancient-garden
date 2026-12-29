"""Regenerate the original Mandarin dialogue with Kokoro zh locally.

Optional authoring tool only. From project root run py -X utf8 tools/voices.py
with numpy, scipy, onnxruntime, praat-parselmouth and FFmpeg. One-time model download
is cached in tmp/voices. See assets/voices/CREDITS.md for source & licensing.
"""
from collections import Counter
from hashlib import sha256
from functools import lru_cache
from pathlib import Path
import json
import re
import subprocess
import sys
from urllib.request import urlopen
from shutil import copyfileobj

import numpy as np
import onnxruntime as ort
from scipy import signal


ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'tmp/voices'
OUT = ROOT / 'assets/voices'
RATE = 24000
sys.path.append(str(CACHE / 'lib'))
REMOTE = ('https://huggingface.co/onnx-community/Kokoro-82M-v1.1-zh-ONNX/'
          'resolve/6cc0f0d2ebe369a68b0df87c2b65c1af8c0ac3e3/')


def cached(name, url=None):
    path = CACHE / name
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        part = path.with_suffix('.part')
        with urlopen(REMOTE + (url or name), timeout=120) as response, part.open('wb') as dest:
            copyfileobj(response, dest)
        part.replace(path)
    return path


# Hand-scored spoken tones, with a space at a word boundary. No G2P service.
# Map the explicit initials and rimes to Kokoro v1.1-zh's phoneme alphabet.
INITIALS = dict(zip('b p m f d t n l g k h j q x zh ch sh r z c s'.split(),
                    'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ', strict=True))
RIMES = dict(zip(
    ('a o e ie ai ei ao ou an en ang eng er i u v ii iii ve ia ian iang iao in ing iong '
     'iu ong ua uai uan uang ui un ueng uo van vn').split(),
    'ㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦㄧㄨㄩㄭ十月压言阳要阴应用又中穵外万王为文瓮我元云', strict=True))


def phonemes(score):
    def syllable(m):
        cons, vowel, tone = m.groups()
        if cons == 'w':
            vowel = {'u':'u', 'ei':'ui', 'en':'un'}.get(vowel, 'u' + vowel)
        if cons == 'y' and not vowel.startswith(('u', 'i')):
            vowel = {'ou':'iu', 'ong':'iong'}.get(vowel, 'i' + vowel)
        if cons in ('j','q','x','y') and vowel.startswith('u'):
            vowel = 'v' + vowel[1:]
        if vowel == 'i' and cons in ('zh','ch','sh','r'):
            vowel = 'iii'
        if vowel == 'i' and cons in ('z','c','s'):
            vowel = 'ii'
        return INITIALS.get(cons, '') + RIMES[vowel] + tone

    normalized = re.sub(r'(?<=\d) (?=[a-z])', '/', score)
    return re.sub(r'(zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])?([aeiouv][a-z]*)([1-5])',
                  syllable, normalized)


@lru_cache
def model():
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 3
    opts.log_severity_level = 3
    path = cached('model.onnx', 'onnx/model.onnx')
    digest = sha256(path.read_bytes()).hexdigest()
    if digest != '94b973941b1852754f979be5d5e20be666d5c81d9bb886b88ae1dc85c9b895ca':
        raise ValueError(f'Unexpected model checksum: {digest}')
    return ort.InferenceSession(str(path), opts, providers=['CPUExecutionProvider'])


def synth(voice, score, speed):
    vocab = json.loads(cached('tokenizer.json').read_text('utf8'))['model']['vocab']
    phones = phonemes(score)
    assert not re.search('[a-z]', phones), phones
    ids = [0] + [vocab[c] for c in phones] + [0]
    file = cached(voice + '.bin', f'voices/z{voice[0]}_{voice[1:]}.bin')
    style = np.fromfile(file, dtype='<f4').reshape(-1,256)[len(phones)-1]
    wav, _ = model().run(None, {
        'input_ids': np.array([ids], np.int64), 'style': style[None,:],
        'speed': np.array([speed], np.float32),
    })
    if not np.isfinite(wav).all() or np.max(abs(wav)) < .01:
        raise ValueError(f'Invalid audio for {voice} {score}')
    return wav


def finish(raw, pitch):
    # Preserve the breath before a phrase, trim model padding, and soften edges.
    x = signal.sosfilt(signal.butter(2, 75, 'highpass', fs=RATE, output='sos'), raw)
    ix = np.flatnonzero(abs(x) > np.max(abs(x)) * .009)
    x = x[max(0, ix[0]-1200):ix[-1]+2100]
    if pitch != 1:
        x = signal.resample_poly(x, 1000, round(1000*pitch))
    x[:220] *= np.linspace(0, 1, 220)
    x[-900:] *= np.linspace(1, 0, 900)
    x *= .096 / np.sqrt(np.mean(x**2))
    return .82 * np.tanh(x / .82)


def encode(path, x):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
                    '-f','f32le','-ar',str(RATE),'-ac','1','-i','pipe:0',
                    '-map_metadata','-1','-c:a','libmp3lame','-b:a','80k',str(path)],
                   input=x.astype('<f4').tobytes(), check=True)


# For calls, sustain the final vowel and vary pitch without raising formants.
# Each knot is (seconds, local duration multiplier, pitch change in semitones).
CURVES = {
    'vendor0-1': [(0,1,1),(.3,.9,1.5),(.53,1.1,1),(.66,1.6,3),(.84,1.45,1),
                  (.96,1.1,.5),(1.4,1,1),(2.4,1,2),(2.67,1,4)],
    'vendor1-1': [(0,1,1),(.4,.82,2),(.69,.92,2),(.82,1.35,3),(1,1.65,4),
                  (1.22,1.35,0),(1.4,.75,1),(3.7,.82,2),(4.3,1.03,1)],
    'vendor3-1': [(0,1,1),(.28,.9,1.4),(.55,1.02,1),(.72,1.5,3),(.92,1.65,.5),
                  (1.07,1.74,.8),(1.23,1,1),(1.9,.96,1),(2.2,1,2)],
    'kidA-1': [(0,1,0),(.2,1.4,.8),(.44,.9,.2),(.9,.97,.4),(1.08,1.18,3),(1.25,1.35,4)],
    'kidA-2': [(0,1,-.6),(.33,.9,.1),(.61,1,1),(.78,1,2),(.96,1.3,4),(1.08,1.4,1)],
    'kidB-1': [(0,1,1),(.22,.9,1.6),(.46,1.25,4),(.61,1.35,5),(.78,1.22,3)],
    'kidB-2': [(0,1,.8),(.15,1,1),(.28,1.27,3),(.47,1.4,5),(.68,1.35,3)],
}


def perform(x, name, high):
    import parselmouth as pm
    from parselmouth.praat import call
    sound = pm.Sound(x, RATE)
    manip = call(sound, 'To Manipulation', .01, 115 if high else 75, 600 if high else 420)
    pitch = call(manip, 'Extract pitch tier')
    duration = call(manip, 'Extract duration tier')
    times, factors, steps = np.asarray(CURVES[name]).T
    for j in range(1, call(pitch, 'Get number of points')+1):
        time = call(pitch, 'Get time from index', j)
        freq = call(pitch, 'Get value at index', j)
        call(pitch, 'Remove point', j)
        call(pitch, 'Add point', time, freq * 2**(np.interp(time, times, steps)/12))
    for time, factor in zip(times, factors):
        if time <= sound.duration:
            call(duration, 'Add point', time, factor)
    call([manip, pitch], 'Replace pitch tier')
    call([manip, duration], 'Replace duration tier')
    y = call(manip, 'Get resynthesis (overlap-add)').values[0]
    return y * min(.82 / np.max(abs(y)), .094 / np.sqrt(np.mean(y**2)))


def render(lines):
    OUT.mkdir(parents=True, exist_ok=True)
    index, counts = [], Counter()
    for kind, voice, speed, pitch, line, score in lines:
        assert len(re.findall('[1-5]', score)) == len(re.findall('[一-龥]', line)), line
        counts[kind] += 1
        name = f'{kind}-{counts[kind]}'
        file = name + '.mp3'
        # Gender denotes the character. Both child roles are performed with
        # light vocal presets, individually tuned for range and pace.
        gender = 'm' if kind == 'kidB' else voice[0]
        pieces = [finish(synth(voice, part, speed), pitch) for part in score.split('|')]
        x = np.concatenate([pieces[0],np.zeros(round(.16*RATE)),pieces[1]]) if len(pieces)>1 else pieces[0]
        if name in CURVES:
            x = perform(x, name, voice[0]=='f')
        encode(OUT / file, x)
        duration = round(len(x)/RATE, 3)
        print(file, line, duration, flush=True)
        index.append(dict(file=file, kind=kind, gender=gender, line=line, duration=duration))
    (OUT/'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=2)+'\n','utf-8')


LINES = [
    ('vendor0','m031',1.00,1.04, '热汤饼喽！客官，来一碗？',
     're4 tang1bing3 lou1!|ke4guan1, lai2 yi4 wan3?'),
    ('vendor0','m031',1.06,1.03, '刚出笼的枣糕，趁热吃啊！',
     'gang1 chu1long2 de5 zao3gao1, chen4re4 chi1 a5!'),
    ('vendor0','m031',1.02,1.03, '您坐，汤饼这就来！',
     'nin2 zuo4, tang1bing3 zhe4 jiu4 lai2!'),
    ('vendor1','m020',.96,1.02, '糖葫芦喽，酸酸甜甜的糖葫芦！',
     'tang2hu2lu2 lou1, suan1suan1 tian2tian2 de5 tang2hu2lu2!'),
    ('vendor1','m020',1.08,1.06, '小郎君，挑一串吧！',
     'xiao3 lang2jun1, tiao1 yi2 chuan4 ba5!'),
    ('vendor1','m020',1.12,1.08, '蜜饯，果子，来尝一尝！',
     'mi4jian4, guo3zi5, lai2 chang2 yi5 chang2!'),
    ('vendor2','f024',1.05,1, '走累了吧？坐下喝盏茶。', 
     'zou3 lei4 le5 ba5? zuo4xia5 he1 zhan3 cha2.'),
    ('vendor2','f024',1.04,1, '新煎的茶，您闻闻这香气。', 
     'xin1 jian1 de5 cha2, nin2 wen2wen5 zhe4 xiang1qi4.'),
    ('vendor2','f024',1.04,1, '这茶还烫，您慢些喝。',
     'zhe4 cha2 hai2 tang4, nin2 man4 xie1 he1.'),
    ('vendor3','f086',1.01,1.02, '卖花灯喽！来挑一盏吧！',
     'mai4 hua1deng1 lou1! lai2 tiao1 yi4 zhan3 ba5!'),
    ('vendor3','f086',1.09,1.02, '小娘子，这盏给你留着呢！',
     'xiao3 niang2zi5, zhe4 zhan3 gei2 ni3 liu2 zhe5 ne5!'),
    ('vendor3','f086',1.01,1.02, '瞧这花灯，点起来多好看！',
     'qiao2 zhe4 hua1deng1, dian3 qi3lai5 duo1 hao3kan4!'),
    ('vendor4','f040',1.07,1.01, '来瞧瞧，新到的云锦！',
     'lai2 qiao2qiao5, xin1 dao4 de5 yun2jin3!'),
    ('vendor4','f040',1.05,1.01, '这把纸伞，画的是牡丹。', 
     'zhe4 ba3 zhi2san3, hua4 de5 shi4 mu3dan1.'),
    ('vendor4','f040',1.10,1.01, '娘子，拿到灯下来瞧，更好看。', 
     'niang2zi5, na2 dao4 deng1xia4 lai2 qiao2, geng4 hao3kan4.'),
    ('friendA','f018',1.06,1, '哎，你猜出那道灯谜了？',
     'ai1, ni3 cai1chu1 na4 dao4 deng1mi2 le5?'),
    ('friendB','m033',1.12,1, '嘘，先别说，让我再想想。', 
     'xu1, xian1 bie2 shuo1, rang4 wo3 zai4 xiang3xiang5.'),
    ('friendA','f018',1.06,1, '今年的灯会，比去年还热闹呢。', 
     'jin1nian2 de5 deng1hui4, bi3 qu4nian2 hai2 re4nao5 ne5.'),
    ('friendB','m033',1.08,1, '走，咱们去城楼那边看烟花。', 
     'zou3, zan2men5 qu4 cheng2lou2 na4bian1 kan4 yan1hua1.'),
    ('friendA','f018',1.10,1, '你闻，哪里来的桂花香？',
     'ni3 wen2, na2li3 lai2 de5 gui4hua1 xiang1?'),
    ('friendB','m033',1.10,1, '前头那家，又在蒸糕了。', 
     'qian2tou5 na4 jia1, you4 zai4 zheng1gao1 le5.'),
    ('kidA','f077',.98,1.19, '来呀，你追我呀！',
     'lai2 ya5, ni3 zhui1 wo3 ya5!'),
    ('kidB','f004',.96,1.12, '等等我！',
     'deng3deng5 wo3!'),
    ('kidA','f077',1.03,1.2, '追不上我啦！',
     'zhui1 bu5 shang4 wo3 la1!'),
    ('kidB','f004',.94,1.12, '我来啦！',
     'wo3 lai2 la5!'),
]

if __name__ == '__main__':
    render(LINES)
