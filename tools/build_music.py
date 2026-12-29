"""Renders static/music/canon-in-d.mp3: a gentle piano, harp and strings arrangement of Pachelbel's Canon in D.
The composition is in the public domain and the instruments are VSCO 2 Community Edition samples (CC0),
https://github.com/sgossner/VSCO-2-CE . Put the .wav files it names in one folder, then:
    python tools/build_music.py <folder>        (needs numpy, scipy and ffmpeg)
"""
import pathlib, re, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, resample, sosfilt

SRC, OUT, SR = pathlib.Path(sys.argv[1]), pathlib.Path('static/music'), 44100
PC = dict(zip(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], range(12)))
rng = np.random.default_rng(7)
note = lambda n: PC[n[:-1]] + 12 * (int(n[-1]) + 1)

bank = {k: {} for k in ('soft', 'piano', 'harp', 'violin', 'viola', 'cello')}
for p in SRC.glob('*.wav'):
    if m := re.match(r'Player_dyn(\d)_rr1_0(\d\d)', p.name): bank['soft' if m[1] == '1' else 'piano'][21 + 2 * int(m[2])] = p
    elif m := re.match(r'KSHarp_(\w#?)(\d)', p.name): bank['harp'][note(m[1] + m[2])] = p
    elif m := re.match(r'(VlnEns_|ViolaEns_)?sus[vV]ib_(\w#?)(\d)', p.name):  # these files count octaves one lower
        bank[{'VlnEns_': 'violin', 'ViolaEns_': 'viola', None: 'cello'}[m[1]]][note(m[2] + m[3]) + 12] = p
# the keys missing between two sampled ones are filled from the nearest
cache = {}
def sample(inst, midi):
    if (inst, midi) not in cache:
        root = min(bank[inst], key=lambda r: abs(r - midi)); _, x = wavfile.read(bank[inst][root]); x = x[:SR * 9].astype(float)
        if x.ndim == 1: x = np.stack([x, x], 1)
        x /= abs(x).max(); on = np.argmax(abs(x).max(1) > (.02 if inst in ('soft', 'piano', 'harp') else .12)); x = x[max(0, on - 200):]
        x = resample(x, int(len(x) / 2 ** ((midi - root) / 12)))
        cache[inst, midi] = x / np.sqrt((x[:SR] ** 2).mean()) * .1  # same loudness for every key
    return cache[inst, midi]

BPM = 63; BEAT = 60 / BPM; CHORD = 2 * BEAT; CYCLE = 8 * CHORD; START = .6
mix = {k: np.zeros((int((START + 8 * CYCLE + 12) * SR), 2)) for k in ('keys', 'strings')}
PAN = dict(soft=-.08, piano=.05, harp=.35, violin=-.35, viola=.2, cello=.3)

def play(inst, n, t, dur, vol):
    midi = note(n) if isinstance(n, str) else n; keys = inst in ('soft', 'piano', 'harp'); x = sample(inst, midi)
    t = START + t + rng.normal(0, .007 if keys else .012); vol *= 1 + rng.normal(0, .06)
    rel, att = (1.1, .002) if keys else (.55, .14); m = min(len(x), int((dur + rel) * SR)); x = x[:m].copy()
    a, r = int(att * SR), min(int(rel * SR), m); x[:a] *= np.linspace(0, 1, a)[:, None]; x[-r:] *= np.cos(np.linspace(0, np.pi / 2, r))[:, None] ** 2
    i = int(max(t, 0) * SR); p = PAN[inst]; mix['keys' if keys else 'strings'][i:i + m] += x * vol * np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * 1.41

def line(inst, notes, cycle, per, vol, legato=1.06):
    """Notes laid evenly over one turn of the eight chords; per = notes on each chord."""
    step = CHORD / per
    for i, n in enumerate(notes.split()): play(inst, n, cycle * CYCLE + i * step, step * legato, vol * (1.08 if i % per == 0 else .94))

ROOT = 'D3 A2 B2 F#2 G2 D2 G2 A2'
ARP = ['D3 A3 D4 F#4', 'A2 E3 A3 C#4', 'B2 F#3 B3 D4', 'F#2 C#3 F#3 A3', 'G2 D3 G3 B3', 'D3 A3 D4 F#4', 'G2 D3 G3 B3', 'A2 E3 A3 C#4']
THEME = 'F#5 E5 D5 C#5 B4 A4 B4 C#5'; SECOND = 'D5 C#5 B4 A4 G4 F#4 G4 E4'; INNER = 'A4 A4 F#4 F#4 D4 D4 D4 E4'
WALK = 'D5 F#5 A5 G5 F#5 D5 F#5 E5 D5 B4 D5 A5 G5 B5 A5 G5'
RISE = 'F#5 D5 E5 C#6 D6 F#6 A5 F#5 B5 G5 A5 F#5 D5 G5 E5 C#5'
FLOW = 'F#5 D5 E5 F#5 E5 C#5 D5 E5 D5 B4 C#5 D5 C#5 A4 B4 C#5 B4 G4 A4 B4 A4 D5 F#5 A5 B5 A5 G5 B5 A5 G5 F#5 E5'
arp = lambda c, inst, vol: [line_at(inst, a, c * CYCLE + i * CHORD, vol) for i, a in enumerate(ARP)]
def line_at(inst, notes, t, vol):
    for j, n in enumerate(notes.split()): play(inst, n, t + j * BEAT / 2, CHORD - j * BEAT / 2, vol * (1.1 if j == 0 else .8))

for c, v in enumerate([.62, .6, .6, .62, .56, .66, .6, .55]): arp(c, 'soft', v)
for c, v in {1: .26, 2: .34, 3: .4, 4: .42, 5: .5, 6: .36, 7: .24}.items(): line('cello', ROOT, c, 1, v)
line('violin', THEME, 1, 1, .26); line('piano', THEME, 1, 1, .34)
line('violin', THEME, 2, 1, .3); line('viola', SECOND, 2, 1, .24); line('piano', WALK, 2, 2, .52)
line('violin', SECOND, 3, 1, .3); line('viola', INNER, 3, 1, .26); line('piano', RISE, 3, 2, .56)
line('violin', THEME, 4, 1, .34); line('viola', SECOND, 4, 1, .28); line('piano', FLOW, 4, 4, .5)
line('violin', RISE, 5, 2, .4); line('viola', THEME, 5, 1, .32); line('piano', FLOW, 5, 4, .42); arp(5, 'harp', .3)
line('violin', THEME, 6, 1, .3); line('viola', INNER, 6, 1, .24); line('piano', WALK, 6, 2, .5); arp(6, 'harp', .22)
line('piano', THEME, 7, 1, .44); line('viola', INNER, 7, 1, .16)
for j, n in enumerate('D2 A2 D3 F#3 A3 D4 F#4 D5'.split()): play('soft', n, 8 * CYCLE + j * .16, 6, .5)  # last chord, rolled
for n in ('D3', 'A3'): play('cello', n, 8 * CYCLE, 3.5, .16)

lp = lambda x, f: sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x, axis=0); hp = lambda x, f: sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x, axis=0)
dry = lp(mix['keys'], 7500) + lp(mix['strings'], 6500) * .9
n = int(3.2 * SR); ir = lp(rng.normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / SR * 2.4)[:, None], 4200); ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
wet = np.stack([fftconvolve(hp(dry, 180)[:, k], ir[:, k])[:len(dry)] for k in (0, 1)], 1)
out = hp(dry + wet * .42, 35); end = int((START + 8 * CYCLE + 7.5) * SR); out = out[:end]; f = int(3.5 * SR); out[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
out = np.tanh(out / np.percentile(abs(out), 99.95) * .8) * .82
OUT.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'loudnorm=I=-20:TP=-2:LRA=9', '-ar', str(SR), '-b:a', '112k',
                '-metadata', 'title=Canon in D', '-metadata', 'composer=Johann Pachelbel', str(OUT / 'canon-in-d.mp3')], input=out.astype('<f4').tobytes(), check=True)
