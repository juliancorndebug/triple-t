#!/usr/bin/env python3
"""Writes the music and sound effects for the game (audio/*.mp3 and js/sfx-map.js).

You only need this to change the audio; the finished files are already in audio/.
Needs: fluidsynth + the FluidR3 GM soundfont, ffmpeg, and  pip install mido numpy scipy
Usage: python3 tools/make_audio.py <folder of ESC-50 .wav clips>   (see CREDITS.md for which ones). Add --sfx-only to leave the music alone.
"""
import sys, os, subprocess, tempfile, json
import numpy as np, mido
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve, resample, sosfiltfilt

SR = 44100
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CLIPS = sys.argv[1]
R = np.random.default_rng(7)
TMP = tempfile.mkdtemp()

# ------------------------------------------------------------------ helpers
NAMES = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def m(n):
    if isinstance(n, (int, np.integer)): return int(n)
    p = NAMES[n[0]]; i = 1
    while n[i] in '#b': p += 1 if n[i] == '#' else -1; i += 1
    return p + 12 * (int(n[i:]) + 1)
hz = lambda n: 440 * 2 ** ((m(n) - 69) / 12)
def filt(x, kind, f, o=2): return sosfilt(butter(o, np.array(f) / (SR / 2), kind, output='sos'), x, axis=0)
def norm(x, peak=0.9): return x * (peak / (np.abs(x).max() + 1e-9))
def env(n, a, r, sus=1.0, curve=2.0):
    e = np.ones(n) * sus; a, r = int(a * SR), int(r * SR); a, r = min(a, n), min(r, n)
    if a: e[:a] = np.linspace(0, 1, a) * sus
    if r: e[n - r:] *= np.linspace(1, 0, r) ** curve
    return e
def T(d): return np.arange(int(d * SR)) / SR
def put(buf, x, at, g=1.0, pan=0.0):
    i = int(at * SR)
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(buf) - i)
    if n <= 0: return
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.2, np.sin((pan + 1) * np.pi / 4) * 1.2
    if x.ndim == 1: buf[i:i + n, 0] += x[:n] * g * l; buf[i:i + n, 1] += x[:n] * g * r
    else: buf[i:i + n] += x[:n] * g * np.array([l, r])
def hall(d=1.9, bright=5200):
    t = T(d); ir = R.normal(size=(len(t), 2)) * np.exp(-t * 6.9 / d)[:, None]; ir[:int(.012 * SR)] = 0
    return filt(ir, 'low', bright) / 22
HALL = hall(); ROOM = hall(0.7, 6500)
def wet(x, ir=HALL, amt=0.35):
    if x.ndim == 1: x = np.stack([x, x], 1)
    y = np.stack([fftconvolve(x[:, k], ir[:, k]) for k in (0, 1)], 1); o = np.zeros_like(y); o[:len(x)] = x
    return o + y * amt

# ------------------------------------------------------------------ dogs
def clip(name, a, d):
    sr, x = wavfile.read(os.path.join(CLIPS, name)); x = x.astype(float) / 32768
    if x.ndim > 1: x = x.mean(1)
    x = x[int(a * sr):int((a + d) * sr)]
    if sr != SR: x = resample(x, int(len(x) * SR / sr))
    f = int(.006 * SR); x[:f] *= np.linspace(0, 1, f); g = int(.05 * SR); x[-g:] *= np.linspace(1, 0, g) ** 1.5
    return norm(filt(x, 'high', 90))
def pitch(x, ratio): # tape-speed change: slower is lower and bigger
    n = int(len(x) / ratio); return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)
RAW = dict(  # name: (samples, their natural pitch in Hz)
    big=[(clip('5-231762-A-0.wav', .05, .36), 496)], deep=[(clip('4-191687-A-0.wav', .30, .30), 519), (clip('4-191687-A-0.wav', .78, .27), 513)],
    mid=[(clip('4-199261-A-0.wav', 1.20, .17), 565), (clip('4-199261-A-0.wav', 1.43, .16), 565)],
    high=[(clip('2-114587-A-0.wav', .02, .17), 1026), (clip('2-114587-A-0.wav', 1.56, .19), 1026)], poodle=[(clip('3-170015-A-0.wav', 1.23, .30), 700)])
def bark(voice, note, k=0, drive=1.4):
    x, f = RAW[voice][k % len(RAW[voice])]; y = pitch(x, hz(note) / f); return np.tanh(norm(y) * drive) / np.tanh(drive)
def growl(d, f0=62, swell=True, up=1.15):
    t = T(d); n = len(t); f = f0 * np.linspace(1, up, n) * (1 + .03 * np.sin(2 * np.pi * 3.1 * t)); ph = np.cumsum(f) / SR
    rough = .55 + .45 * np.clip(np.sin(2 * np.pi * np.cumsum(np.linspace(24, 33, n) * (1 + .08 * np.interp(t, np.linspace(0, d, 40), R.normal(size=40)))) / SR), -.6, 1)
    src = (2 * (ph % 1) - 1) + .55 * R.normal(size=n) * (.4 + .6 * ((ph % 1) < .4)); src *= rough; y = np.zeros(n)
    for c, bw, g in ((230, 90, 1.1), (520, 160, 1.0), (1150, 300, .42), (2500, 700, .16)): y += filt(src, 'band', [max(40, c - bw), c + bw]) * g
    y = np.tanh(y * 2.4); return norm(y * (env(n, d * .65, .12) if swell else env(n, .05, .2)))
def howl(notes, d, vib=5.2, breath=.05, voices=3, spread=.007): # notes: [(time 0..1, pitch)], an "arooo" that slides between them
    t = T(d); n = len(t); out = np.zeros((n, 2)); ts = np.array([a for a, _ in notes]) * d; ps = np.array([np.log2(hz(p)) for _, p in notes])
    for v in range(voices):
        lag = v * .05; u = np.clip(t - lag, 0, d); lp = np.interp(u, ts, ps); k = int(.09 * SR); lp = np.convolve(np.pad(lp, (k, k), 'edge'), np.hanning(2 * k + 1) / np.hanning(2 * k + 1).sum(), 'valid')
        f = 2 ** (lp + (v - (voices - 1) / 2) * spread + .006 * np.sin(2 * np.pi * (vib + v * .3) * t + v) * np.clip((t / d - .25) * 3, 0, 1)); ph = 2 * np.pi * np.cumsum(f) / SR
        op = np.clip(t / (.22 * d), 0, 1); h = [1, .55 * (1 - .45 * op), .34 * (1 - .7 * op), .16 * (1 - .75 * op), .07 * (1 - .8 * op), .03]
        y = sum(a * np.sin(ph * (i + 1) + i * .4) for i, a in enumerate(h)); y += filt(R.normal(size=n), 'band', [500, 2600]) * breath * 3; y *= env(n, .1 + .03 * v, d * .3, curve=1.4)
        p = (v - (voices - 1) / 2) * .5; out[:, 0] += y * (1 - p) / 2; out[:, 1] += y * (1 + p) / 2
    return norm(out, .8)

# ------------------------------------------------------------------ orchestra
P = dict(tpt=56, tbn=57, tuba=58, mute=59, hn=60, brass=61, str=48, cel=42, trem=44, pizz=45, cb=43, cl=71, bsn=70, pic=72, fl=73, timp=47, xyl=13, glk=9, ob=68, cho=52, hit=55)
class Score:
    def __init__(s, bpm, patches, vol): s.bpm = bpm; s.ev = []; s.ch = {}; c = 0; s.vol = vol; [s.ch.__setitem__(p, i + (i >= 9)) for i, p in enumerate(patches)]; s.end = 0
    def n(s, inst, beat, dur, note, vel=90, hum=1):
        for q in (note if isinstance(note, (list, tuple)) else [note]):
            t = beat + R.normal() * .008 * hum; v = int(np.clip(vel + R.normal() * 4 * hum, 1, 127)); ch = 9 if inst == 'dr' else s.ch[inst]
            s.ev.append((max(0, t), 1, ch, m(q), v)); s.ev.append((max(0, t) + dur, 0, ch, m(q), 0)); s.end = max(s.end, beat + dur)
    def line(s, insts, beat, notes, vel=90, oct=0, leg=.92): # notes: [(pitch or None, beats)]
        for p, d in notes:
            if p is not None:
                for i in (insts if isinstance(insts, (list, tuple)) else [insts]): s.n(i, beat, d * leg, (m(p) + 12 * oct), vel)
            beat += d
        return beat
    def cc(s, inst, beat, a, b, beats): # crescendo with expression
        for k in range(17): s.ev.append((beat + beats * k / 16, 2, s.ch[inst], 11, int(a + (b - a) * k / 16)))
    def render(s, tail=3.0):
        f = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); f.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
        for p, c in s.ch.items(): tr.append(mido.Message('program_change', channel=c, program=P[p])); tr.append(mido.Message('control_change', channel=c, control=7, value=s.vol.get(p, (90, 64))[0])); tr.append(mido.Message('control_change', channel=c, control=10, value=s.vol.get(p, (90, 64))[1])); tr.append(mido.Message('control_change', channel=c, control=91, value=62))
        tr.append(mido.Message('program_change', channel=9, program=48)); tr.append(mido.Message('control_change', channel=9, control=7, value=s.vol.get('dr', (96, 64))[0])); tr.append(mido.Message('control_change', channel=9, control=91, value=55)); last = 0
        for t, k, c, a, b in sorted(s.ev, key=lambda e: (e[0], e[1])):
            q = int(t * 480); msg = mido.Message('note_on' if k == 1 else 'note_off', channel=c, note=a, velocity=b) if k < 2 else mido.Message('control_change', channel=c, control=a, value=b); msg.time = max(0, q - last); last = max(last, q); tr.append(msg)
        a, w = os.path.join(TMP, 'a.mid'), os.path.join(TMP, 'a.wav'); f.save(a)
        subprocess.run(['fluidsynth', '-ni', '-g', '0.55', '-R', '1', '-C', '0', '-o', 'synth.reverb.room-size=0.72', '-o', 'synth.reverb.level=0.7', '-o', 'synth.reverb.width=0.9', '-o', 'synth.polyphony=512', '-F', w, '-r', str(SR), SF2, a], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x = wavfile.read(w)[1].astype(float) / 32768; n = int((s.end * 60 / s.bpm + tail) * SR); return np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]

CH = dict(Dm=['D3', 'F3', 'A3', 'D4'], Bb=['D3', 'F3', 'Bb3', 'D4'], A=['C#3', 'E3', 'A3', 'C#4'], A7=['C#3', 'E3', 'G3', 'A3'], F=['C3', 'F3', 'A3', 'C4'], Gm=['D3', 'G3', 'Bb3', 'D4'], C=['C3', 'E3', 'G3', 'C4'], Eh=['D3', 'E3', 'G3', 'Bb3'], C7=['C3', 'E3', 'G3', 'Bb3'], D=['D3', 'F#3', 'A3', 'D4'])
RT = dict(Dm='D2', Bb='Bb1', A='A1', A7='A1', F='F1', Gm='G1', C='C2', Eh='E1', C7='C2', D='D2')
MIX = dict(tpt=(92, 74), tbn=(92, 84), tuba=(96, 80), hn=(108, 44), str=(92, 50), cel=(96, 84), trem=(74, 40), pizz=(100, 52), cb=(104, 92), cl=(90, 58), bsn=(98, 72), pic=(66, 40), timp=(116, 64), xyl=(86, 34), glk=(70, 30), dr=(98, 64))

# The tune. Four bars up the stairs with chest out, then the dogs answer.
TUNE = [('D4', 1), ('D4', .5), ('E4', .5), ('F4', 1), ('A4', 1), ('D5', 1.5), ('C5', .5), ('A4', 1), (None, 1), ('Bb4', 1), ('A4', .5), ('G4', .5), ('F4', 1), ('D4', 1), ('E4', 1.5), ('F4', .5), ('E4', 1), (None, 1),
        ('D4', 1), ('D4', .5), ('E4', .5), ('F4', 1), ('A4', 1), ('C5', 1), ('D5', .5), ('C5', .5), ('F5', 1.5), ('E5', .5), ('D5', 1), ('Bb4', 1), ('C#5', 1), ('E5', 1), ('D5', 1.6), (None, 2.4)]
TCH = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'F', ('Gm', 'A7'), 'Dm']

class Dogs:
    def __init__(s, beats, bpm): s.b = 60 / bpm; s.x = np.zeros((int((beats * s.b + 5) * SR), 2)); s.barks = s.x.copy(); s.k = 0
    def at(s, beat, voice, note, g=.8, pan=0, lead=.012): s.k += 1; put(s.barks, bark(voice, note, s.k), beat * s.b - lead, g, pan)
    def woof(s, beat, ch='Dm', g=1.0): # the whole pack on one chord: Sebastian low, Peanut middle, Cookie on top
        lo, md, hi = dict(Dm=('D4', 'A4', 'D6'), A=('C#4', 'A4', 'C#6'), Bb=('D4', 'Bb4', 'D6'), F=('C4', 'A4', 'C6'), Gm=('D4', 'G4', 'D6'))[ch]
        s.at(beat, 'deep', lo, .95 * g, -.15); s.at(beat, 'mid', md, .6 * g, .35); s.at(beat, 'high', hi, .22 * g, -.45)
    def growl(s, beat, beats, g=.5, f0=62, pan=0): put(s.x, growl(beats * s.b, f0), beat * s.b, g * 1.25, pan)
    def howl(s, beat, beats, notes, g=.4, pan=0): put(s.x, howl(notes, beats * s.b), beat * s.b, g * 1.6, pan)

def gallop(s, bar, ch, vel=78, insts=('cel',), octv=0): # dum da-da dum da-da
    cs = ch if isinstance(ch, tuple) else (ch, ch)
    for q in range(4):
        r = m(RT[cs[q // 2]]) + 12 + 12 * octv; f = r + 7
        for i in insts: s.n(i, bar * 4 + q, .3, [r, f] if q % 2 == 0 else [r], vel + (10 if q % 2 == 0 else 0)); s.n(i, bar * 4 + q + .5, .16, r, vel - 14); s.n(i, bar * 4 + q + .75, .16, r, vel - 10)
def march(s, bar, vel=70, big=False, fill=False):
    b = bar * 4
    for q in range(4): s.n('dr', b + q, .1, 38, vel + (12 if q % 2 else 2)); s.n('dr', b + q + .5, .1, 38, vel - 24); s.n('dr', b + q + .75, .1, 38, vel - 16)
    s.n('dr', b, .5, 36, vel + 24); s.n('dr', b + 2, .5, 36, vel + 14)
    if big: s.n('dr', b, 2, 49, vel + 14)
    if fill:
        for k in range(8): s.n('dr', b + 2 + k * .25, .1, 38, 46 + k * 8)
def low(s, bar, ch, vel=92):
    cs = ch if isinstance(ch, tuple) else (ch, ch)
    for h in (0, 1): r = m(RT[cs[h]]); s.n('tuba', bar * 4 + h * 2, .8, r + 12, vel); s.n('cb', bar * 4 + h * 2, 1.2, r + 12, vel); s.n('cb', bar * 4 + h * 2 + 1, .7, r + (7 if h == 0 else 0) + 12, vel - 16); s.n('timp', bar * 4 + h * 2, .8, (r + 12 if r + 12 >= 38 else r + 24) if h == 0 else m('A2') if cs[1] in ('Dm', 'A', 'A7') else r + 24 - (12 if r + 24 > 57 else 0), vel - 4)
def stab(s, beat, ch, vel=112, dur=.3):
    s.n('tbn', beat, dur, CH[ch][:3], vel); s.n('tpt', beat, dur, [m(x) + 12 for x in CH[ch][1:]], vel - 6); s.n('hn', beat, dur, CH[ch], vel); s.n('timp', beat, .5, m(RT[ch]) + (12 if m(RT[ch]) + 12 >= 38 else 24), vel); s.n('dr', beat, .4, 36, vel); s.n('dr', beat, .2, 38, vel - 6); s.n('str', beat, dur, [m(x) + 12 for x in CH[ch]], vel - 12)

def boss():
    bpm = 150; s = Score(bpm, ['tpt', 'tbn', 'tuba', 'hn', 'str', 'cel', 'trem', 'pizz', 'cb', 'cl', 'bsn', 'pic', 'timp', 'xyl', 'glk'], MIX); D = Dogs(46 * 4, bpm); I = 2
    # ---- 2 bars to clear the throat: growl, roll, WOOF
    for k in range(24): s.n('timp', k * .25, .3, 'A2', 34 + k * 3); 
    s.n('trem', 0, 5.8, ['A3', 'E4', 'A4'], 70); s.cc('trem', 0, 30, 120, 6); D.growl(0, 6, .62, 54); s.line(['hn', 'tpt'], 4, [('A3', .33), ('A3', .33), ('A3', .34), ('C#4', .5), ('E4', .5)], 104); 
    for q, c in ((6, 'A'), (6.5, 'A'), (7, 'A')): stab(s, q, c, 108); D.woof(q, c, 1)
    def theme(bar, full):
        b = bar * 4; s.line('hn', b, TUNE, 108); s.line('tpt', b, TUNE, 98 if full else 84); s.line('tbn', b, TUNE, 84, -1)
        if full: s.line('str', b, TUNE, 100, 1); s.line('xyl', b, TUNE, 78, 1); s.line('pic', b, TUNE, 74, 2)
        else: s.line('str', b, TUNE, 74)
        for i, ch in enumerate(TCH):
            gallop(s, bar + i, ch, 80 if full else 72); low(s, bar + i, ch, 98 if full else 90); march(s, bar + i, 72 if full else 60, full and i % 4 == 0, i in (3, 7))
            for h, c in enumerate(ch if isinstance(ch, tuple) else (ch, ch)): s.n('trem', b + i * 4 + h * 2, 1.9, [m(x) + 12 for x in CH[c][1:]], 58 if full else 50)
        for i, c in ((1, 'Dm'), (3, 'A')): # the hook: WOOF WOOF!
            for q in (3, 3.5): stab(s, b + i * 4 + q, c, 100 if full else 88); D.woof(b + i * 4 + q, c, 1.0 if full else .92)
        for q in ((2, 2.5, 3) if not full else (2, 2.5, 3, 3.5)): stab(s, b + 28 + q, 'Dm' if q < 3.5 else 'A', 104); D.woof(b + 28 + q, 'Dm' if q < 3.5 else 'A', 1.0)
        if full: # clarinets and piccolo scampering between phrases
            for i, run in ((1, ['A5', 'B5', 'C#6', 'D6']), (5, ['C6', 'D6', 'E6', 'F6'])): [s.n(k, b + i * 4 + 2 + j * .25, .2, n, 82) for j, n in enumerate(run) for k in ('cl', 'pic')]
            s.n('dr', b, 2, 49, 100); s.n('glk', b + 4, 1, 'D6', 80); s.n('glk', b + 20, 1, 'F6', 80)
    theme(I, False); theme(I + 8, True)
    # ---- the swagger: bassoon and clarinet strut, Sebastian growls on the off bars
    B = (I + 16) * 4; t = 2 / 3
    st = [[(0, 'D4'), (t, 'F4'), (1, 'A4'), (1 + t, 'G#4'), (2, 'A4'), (2 + t, 'F4'), (3, 'D4')], [(0, 'D5'), (t, 'C5'), (1, 'A4')], [(0, 'G4'), (t, 'Bb4'), (1, 'D5'), (1 + t, 'C#5'), (2, 'D5'), (2 + t, 'Bb4'), (3, 'G4')], [(0, 'E4'), (t, 'F4'), (1, 'E4')],
          [(0, 'Bb4'), (t, 'D5'), (1, 'F5'), (1 + t, 'E5'), (2, 'F5'), (2 + t, 'D5'), (3, 'Bb4')], [(0, 'G4'), (t, 'Bb4'), (1, 'D5'), (2, 'D5'), (2 + t, 'E5'), (3, 'F5'), (3 + t, 'F#5')], [(0, 'G5'), (t, 'F5'), (1, 'E5'), (1 + t, 'D5'), (2, 'Bb4'), (2 + t, 'G4'), (3, 'E4')], [(0, 'A4'), (1, 'C#5'), (2, 'E5'), (3, 'G5')]]
    for i, (bar, ch) in enumerate(zip(st, ['Dm', 'Dm', 'Gm', 'A', 'Bb', 'Gm', 'Eh', 'A7'])):
        b = B + i * 4
        for q, n in bar: d = .3 if i < 7 else .9; s.n('bsn', b + q, d, m(n) - 12, 104); s.n('cl', b + q, d, n, 92); s.n('pizz', b + q, d, m(n), 92); s.n('xyl', b + q, .2, m(n) + 12, 62); (i >= 4) and s.n('tpt', b + q, d, n, 74); (i >= 4) and s.n('hn', b + q, d, m(n) - 12, 82)
        r = m(RT[ch]) + 12
        for q in (0, 2): s.n('tuba', b + q, .45, r if q == 0 else r - 5 if r - 5 >= 26 else r + 7, 104); s.n('cb', b + q, .5, r if q == 0 else r + 7, 100); s.n('dr', b + q, .3, 36, 92); s.n('timp', b + q, .4, r if r >= 38 else r + 12, 72)
        for q in (1, 3): s.n('pizz', b + q, .3, [m(x) + 12 for x in CH[ch][1:]], 84); s.n('hn', b + q, .25, CH[ch][1:], 72); s.n('dr', b + q, .1, 38, 66); s.n('dr', b + q + t, .1, 38, 40)
        if i in (1, 3): D.growl(b + 1.7, 2.1, .72, 66 if i == 1 else 58, -.1); s.n('tbn', b + 2, 1.6, ['D3', 'A2'] if i == 1 else ['C#3', 'A2'], 78)
        if i in (0, 2, 4): D.at(b + 3.5, 'high', 'D6' if i != 4 else 'F6', .34, .5)
        if i == 5: D.at(b + 1.5, 'mid', 'D5', .5, .3)
        if i == 7: [D.woof(b + q, 'A', .7 + q * .1) for q in range(4)]; [s.n('dr', b + k * .25, .1, 38, 40 + k * 5) for k in range(16)]; [stab(s, b + q, 'A7', 84 + q * 8, .5) for q in range(4)]
    # ---- moonlight: big strings in F, and the pack howls
    C = (I + 24) * 4; mel = [('A4', 2), ('C5', 1), ('F5', 1), ('E5', 3), ('D5', .5), ('C5', .5), ('D5', 2), ('F5', 1), ('A5', 1), ('G5', 1.5), ('F5', .5), ('D5', 2), ('C5', 2), ('F5', 1), ('G5', 1), ('A5', 1.5), ('Bb5', .5), ('A5', 1), ('F5', 1), ('G5', 2), ('Bb5', 1), ('G5', 1), ('A5', 4)]
    s.line('str', C, mel, 108, 0, 1.0); s.line('str', C, mel, 92, -1, 1.0); s.line('hn', C, mel, 74, -1, 1.0); s.line('glk', C, [x for x in mel], 46, 1)
    for i, ch in enumerate(['F', 'C', 'Dm', 'Bb', 'F', 'Bb', ('Gm', 'C7'), 'A7']):
        b = C + i * 4; low(s, 0 if 0 else (I + 24 + i), ch, 82); gallop(s, I + 24 + i, ch, 62)
        for h, c in enumerate(ch if isinstance(ch, tuple) else (ch, ch)): [s.n('cl', b + h * 2 + k * .5, .45, m(CH[c][[0, 2, 1, 3][k]]) + 12, 62) for k in range(4)]; s.n('trem', b + h * 2, 1.95, [m(x) + 12 for x in CH[c]], 56)
        if i == 0: s.n('dr', b, 3, 49, 108)
        if i >= 6: march(s, I + 24 + i, 56 + (i - 6) * 14, False, i == 7)
    D.howl(C + 4, 4.2, [(0, 'G4'), (.16, 'E5'), (.7, 'E5'), (1, 'C5')], .44, -.3); D.howl(C + 12, 4, [(0, 'F4'), (.18, 'D5'), (.7, 'D5'), (1, 'Bb4')], .44, .3)
    D.howl(C + 20, 4, [(0, 'A4'), (.18, 'F5'), (.75, 'F5'), (1, 'D5')], .42, -.2)
    for p, a, z in ((-.5, 'A4', 'E5'), (0, 'E4', 'C#5'), (.5, 'A3', 'A4')): D.howl(C + 27.5, 4.6, [(0, a), (.3, z), (.85, z), (1, a)], .3, p)
    s.line(['tpt', 'hn'], C + 30, [('A4', .33), ('A4', .33), ('A4', .34), ('C#5', .5), ('E5', .5)], 108)
    # ---- everybody
    theme(I + 32, True); [s.n('dr', (I + 32 + i) * 4, 2.5, 49 if i % 2 == 0 else 57, 104) for i in range(0, 8, 2)]
    # ---- and round again: strut down the scale, bark, breathe in
    E = (I + 40) * 4
    for i, (ch, run) in enumerate((('Dm', ['D5', 'C5', 'Bb4', 'A4']), ('Bb', ['Bb4', 'A4', 'G4', 'F4']), ('Gm', ['G4', 'F4', 'E4', 'D4']))):
        b = E + i * 4; low(s, I + 40 + i, ch, 98); march(s, I + 40 + i, 70)
        for k, n in enumerate(run): [s.n(j, b + k * .5, .42, m(n) + o, 100) for j, o in (('tpt', 0), ('hn', -12), ('str', 12), ('tbn', -12), ('xyl', 12))]
        for q in (2, 2.75, 3.5): stab(s, b + q, ch, 100, .22); D.woof(b + q, ch, .95)
    b = E + 12; [s.n('timp', b + k * .25, .3, 'A2', 50 + k * 4) for k in range(16)]; [s.n('dr', b + k * .25, .1, 38, 36 + k * 5) for k in range(16)]; s.n('trem', b, 3.9, ['A3', 'C#4', 'G4', 'A4'], 84); s.cc('trem', b, 50, 127, 4); D.growl(b, 3.2, .7, 58); s.line(['hn', 'tpt'], b, [('A4', 1), ('C#5', 1), ('E5', 1), ('A5', .9)], 108); D.at(b + 3.5, 'big', 'A4', .9)
    return s, D, I * 4, (I + 44) * 4

def title():
    bpm = 112; s = Score(bpm, ['cl', 'bsn', 'pizz', 'xyl', 'cb', 'hn', 'str', 'glk', 'fl', 'timp', 'tuba', 'trem'], MIX); D = Dogs(68, bpm); I = 0
    for rep in (0, 1):
        o = rep * 32
        s.line('cl' if rep == 0 else ['cl', 'fl'], o, TUNE, 94, 0, .7); s.line('bsn', o, TUNE, 82, -1, .6)
        if rep: s.line('str', o, TUNE, 66, 0); s.line('xyl', o, TUNE, 56, 1, .5)
        for i, ch in enumerate(TCH):
            cs = ch if isinstance(ch, tuple) else (ch, ch); b = o + i * 4
            for h, c in enumerate(cs):
                r = m(RT[c]) + 12; s.n('cb', b + h * 2, .6, r if h == 0 else r + 7 if c == cs[0] and ch != tuple else r, 92); s.n('tuba', b + h * 2, .35, r if h == 0 else r - 5 if r > 33 else r + 7, 74)
                s.n('pizz', b + h * 2 + 1, .4, [m(x) + 12 for x in CH[c][1:]], 84); rep and s.n('hn', b + h * 2 + 1, .25, CH[c][1:], 56)
                s.n('dr', b + h * 2 + 1, .1, 38, 34); s.n('dr', b + h * 2 + 1.67, .1, 38, 22); s.n('dr', b + h * 2, .2, 36, 52)
        for i, c in ((1, 'Dm'), (3, 'A')): D.at(o + i * 4 + 3, 'mid', 'A4', .42, .3); D.at(o + i * 4 + 3.5, 'high' if rep else 'mid', 'D6' if rep and i == 1 else 'A4' if not rep else 'C#6', .24 if rep else .34, -.3); s.n('pizz', o + i * 4 + 3, .3, CH[c], 92); s.n('pizz', o + i * 4 + 3.5, .3, CH[c], 86)
        for q, v, n in ((2, 'deep', 'D4'), (2.5, 'mid', 'A4'), (3, 'high', 'D6')): D.at(o + 28 + q, v, n, .5 if v != 'high' else .24, (q - 2.5) * .8); s.n('pizz', o + 28 + q, .3, CH['Dm'], 92); s.n('timp', o + 28 + q, .4, 'D3', 62)
    return s, D, 0, 64

def master(x, drive=1.25): # warm, a touch of old cinema horn, still full range
    x = filt(x, 'high', 38); mid = x.mean(1, keepdims=True); x = mid + (x - mid) * 1.1; x = x + .16 * filt(x, 'band', [900, 3600])
    e = np.sqrt(filt((x ** 2).mean(1), 'low', 4, 1).clip(1e-9)); g = np.minimum(1, (np.percentile(e, 80) / e.clip(1e-6)) ** .35)[:, None]; x = norm(x * g, 1.0); return np.tanh(x * drive * 1.25) / np.tanh(drive * 1.25)
def mp3(x, name, kbps, mono=False, peak=.89):
    w = os.path.join(TMP, 'o.wav'); x = norm(x, peak); wavfile.write(w, SR, (x * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w] + (['-ac', '1'] if mono else []) + ['-c:a', 'libmp3lame', '-b:a', f'{kbps}k', os.path.join(OUT, 'audio', name)], check=True)

def loopify(x, a, b, pre=.4, post=.6): # wrap the ringing tail back over the start of the loop, then add run-in and run-out so encoder padding never clicks
    i, j = int(a * SR), int(b * SR); L = j - i; body = x[:j].copy(); tail = x[j:j + L]; body[i:i + len(tail)] += tail; loop = body[i:j]
    return np.concatenate([x[:i], loop, loop[:int(post * SR)]]) if a > pre else np.concatenate([loop[-int(pre * SR):], loop, loop[:int(post * SR)]])

META = {}
def make_music():
    for name, fn, g, bk, room, rv, kb in (('boss', boss, .54, .27, ROOM, .1, 112), ('title', title, .5, .5, HALL, .42, 96)):  # level of howls and growls, level of barks, echo type and amount on the barks
        s, D, a, b = fn(); x = s.render(4); d = wet(filt(D.x, 'low', 9000), HALL, .42) * g; e = wet(filt(D.barks, 'low', 9000), room, rv) * bk; q = min(len(d), len(e)); d = d[:q] + e[:q]; n = max(len(x), len(d)); y = norm(np.pad(x, ((0, n - len(x)), (0, 0))), .8); z = np.pad(d, ((0, n - len(d)), (0, 0)))[:n]
        duck = 1 - .28 * np.clip(filt(np.abs(z).max(1), 'low', 12, 1) * 2.2 / g, 0, 1); y = y * duck[:, None] + z; q = 60 / s.bpm; y = master(loopify(y, a * q, b * q)); mp3(y, name + '.mp3', kb)
        st = a * q if a * q > .4 else .4; META[name] = dict(start=round(st, 5), end=round(st + (b - a) * q, 5)); print(name, META[name], f'{len(y) / SR:.1f}s')

# ------------------------------------------------------------------ effects
def gm(bpm, patches, f, tail=1.2, vol=None): s = Score(bpm, patches, dict(MIX, **(vol or {}))); f(s); x = s.render(tail); return x
def sweep(d, f0, f1, curve=1.0, shape='sin'): t = T(d) / d; f = f0 * (f1 / f0) ** (t ** curve); ph = np.cumsum(f) / SR; return np.sin(2 * np.pi * ph) if shape == 'sin' else 2 * np.abs(2 * (ph % 1) - 1) - 1
def noise(d, lo, hi): return norm(filt(R.normal(size=int(d * SR)), 'band', [lo, hi]))
def whistle(d, f0, f1, c=1.0): t = T(d); return norm(sweep(d, f0, f1, c) + .14 * sweep(d, 2 * f0, 2 * f1, c) + .05 * noise(d, 1500, 6000)) * env(len(t), .02, d * .35)
def thud(d=.4, f=95): return norm(sweep(d, f * 1.8, f * .5, .5) * env(int(d * SR), .002, d * .95) + .35 * noise(d, 60, 900) * np.exp(-T(d) * 38))
def boing(d=.5, f=190): t = T(d); return norm(np.sin(2 * np.pi * np.cumsum(f * (1 + .55 * t / d) * (1 + .34 * np.sin(2 * np.pi * 15 * t) * np.exp(-t * 5))) / SR) * np.exp(-t * 7) + .3 * np.sin(2 * np.pi * np.cumsum(f * 3 * (1 + .3 * np.sin(2 * np.pi * 15 * t))) / SR) * np.exp(-t * 11))
def mixed(d, *parts):
    b = np.zeros((int(d * SR), 2)); [put(b, x, at, g, pan) for x, at, g, pan in parts]; return b
def effects():
    F = {}; st = lambda x: x if x.ndim == 2 else np.stack([x, x], 1)
    F['jump'] = whistle(.2, 420, 980, .8) * .5; F['jump2'] = whistle(.26, 620, 1650, .8) * .5; F['land'] = thud(.16, 120) * .55
    F['swing'] = filt(noise(.24, 500, 5200), 'low', 4200) * np.hanning(int(.24 * SR)) ** 1.5 * .7
    F['bonk'] = mixed(1.1, (gm(120, ['xyl', 'timp'], lambda s: (s.n('dr', 0, .2, 76, 127, 0), s.n('dr', 0, .2, 38, 100, 0), s.n('timp', 0, .5, 'D3', 118, 0), [s.n('xyl', .12 + k * .09, .2, n, 96, 0) for k, n in enumerate(['A5', 'F5', 'D5'])]), .6), 0, 1.1, 0), (thud(.25, 160), 0, .8, 0))
    F['clang'] = gm(120, ['glk'], lambda s: (s.n('dr', 0, .3, 53, 127, 0), s.n('dr', 0, .3, 56, 100, 0), s.n('glk', 0, .6, ['C#6', 'D6'], 120, 0)), .9)
    F['chomp'] = mixed(.6, (gm(120, ['xyl'], lambda s: (s.n('dr', 0, .1, 77, 127, 0), s.n('dr', .04, .1, 76, 127, 0), s.n('dr', 0, .1, 37, 127, 0)), .3), 0, 1.6, 0), (thud(.34, 85), .01, .9, 0), (growl(.3, 80, False), .05, .45, 0))
    F['growl'] = growl(.8, 60) * .9; F['growl2'] = growl(.6, 70, True, 1.4) * .9; F['lunge'] = mixed(.4, (bark('deep', 'A3'), 0, .9, 0))
    F['glance'] = gm(120, ['xyl', 'pizz'], lambda s: (s.n('xyl', 0, .1, 'E5', 88, 0), s.n('pizz', 0, .2, 'E4', 104, 0)), .3); F['glance2'] = gm(120, ['xyl', 'pizz'], lambda s: (s.n('xyl', 0, .1, 'Bb4', 88, 0), s.n('pizz', 0, .2, 'Bb3', 104, 0)), .3)
    t = T(.5); F['lick'] = norm(filt(R.normal(size=len(t)), 'band', [700, 2400]) * (np.sin(2 * np.pi * 9 * t) ** 2) * np.hanning(len(t)) + .7 * sweep(.5, 260, 760, 1.4) * np.hanning(len(t)) ** 2) * .55
    b = np.zeros(int(1.4 * SR)); [np.add.at(b, np.arange(int(.17 * SR)) + int((k * .175) * SR), noise(.17, 700 if k % 2 else 1100, 3200 if k % 2 else 4600) * np.hanning(int(.17 * SR)) ** 1.2 * (.8 if k % 2 else 1)) for k in range(7)]; F['pant'] = norm(b) * .45
    F['hurt'] = gm(150, ['mute', 'tbn', 'timp'], lambda s: (s.n('mute', 0, .3, ['Bb4', 'E5'], 118, 0), s.n('mute', .4, .5, ['A4', 'Eb5'], 108, 0), s.n('tbn', 0, .5, ['Bb2', 'E3'], 110, 0), s.n('timp', 0, .5, 'Bb2', 115, 0), s.n('dr', 0, .3, 49, 80, 0)), .7)
    F['squelch'] = mixed(.8, (norm(filt(R.normal(size=int(.5 * SR)), 'band', [180, 1400]) * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(np.linspace(34, 12, int(.5 * SR))) / SR)) * env(int(.5 * SR), .01, .35)), 0, .9, 0), (boing(.4, 120), .02, .4, 0))
    F['bounce'] = boing(.4, 170) * .7; F['pop'] = mixed(.5, (norm(sweep(.09, 380, 1300)) * env(int(.09 * SR), .002, .05), 0, .9, 0), (noise(.4, 700, 4000) * np.exp(-T(.4) * 12), .05, .4, 0))
    F['blow'] = mixed(1.2, (noise(1.0, 260, 1500) * np.hanning(int(1.0 * SR)) ** .7, 0, .9, -.6), (norm((2 * ((np.cumsum(np.linspace(95, 58, int(.7 * SR))) / SR) % 1) - 1) * R.uniform(.6, 1, int(.7 * SR))) * env(int(.7 * SR), .03, .3), .05, .28, -.6))
    F['stink'] = gm(140, ['bsn', 'cl', 'tuba'], lambda s: (s.line('bsn', 0, [('A2', .5), ('Bb2', .5), ('A2', .5), ('G#2', .9)], 118, 0, .8), s.line('tuba', 0, [('D2', 2.2)], 80)), .5)
    F['alarm'] = mixed(1.5, (gm(150, ['trem', 'timp', 'tbn'], lambda s: (s.n('trem', 0, 2.6, ['D3', 'G#3', 'D4'], 100), [s.n('timp', k * .167, .2, 'D2', 60 + k * 4, 0) for k in range(16)], s.n('tbn', 0, .4, ['D3', 'G#3'], 112), s.n('tbn', .67, 1.4, ['D3', 'G#3'], 118)), .3), 0, 1, 0))
    d = 1.6; t = T(d); F['rumble'] = norm(filt(R.normal(size=len(t)), 'low', 85, 3) * (.7 + .3 * np.sin(2 * np.pi * 11 * t)) * env(len(t), .8, .25)) * .95
    big = np.concatenate([bark('big', 'F4', drive=2.6), np.zeros(int(.02 * SR))]); w = mixed(3.0, (norm(big), 0, 1.0, .5), (bark('deep', 'F3', 0, 2.2), .015, .9, .2), (bark('poodle', 'F5', 0, 2), 0, .35, .6), (thud(.9, 62), 0, 1.0, 0), (norm(filt(R.normal(size=int(1.6 * SR)), 'low', 120, 3) * np.exp(-T(1.6) * 2.4)), .05, .8, 0)); F['bark'] = wet(np.tanh(w * 1.5), HALL, .9)[:int(3.2 * SR)]
    crack = mixed(1.8, *[(noise(.05, 900, 6000) * np.exp(-T(.05) * 60), k * .05 + R.uniform(0, .03), .4 + .05 * k, .2) for k in range(9)], (thud(.8, 60), .62, 1, 0), (noise(.8, 300, 3500) * np.exp(-T(.8) * 5), .6, .5, 0)); F['tree'] = wet(crack, ROOM, .4) * .8
    F['splat'] = mixed(.9, (thud(.4, 70), 0, 1, -.4), (F['squelch'][:, 0], .02, .5, -.4), (gm(120, ['timp'], lambda s: (s.n('dr', 0, .3, 38, 127, 0), s.n('dr', 0, .5, 49, 90, 0)), .6), 0, .9, -.3))
    F['heart'] = gm(160, ['glk', 'hn', 'str'], lambda s: ([s.n('glk', k * .25, .6, n, 108, 0) for k, n in enumerate(['D5', 'F#5', 'A5', 'D6'])], s.n('str', .5, 1.4, ['D4', 'F#4', 'A4', 'D5'], 92), s.n('hn', .5, 1.2, ['D4', 'A4'], 92)), .9)
    F['drop'] = mixed(.5, (thud(.36, 100), 0, .9, 0), (gm(120, ['xyl'], lambda s: s.n('dr', 0, .1, 77, 110, 0), .2), 0, .8, 0)); F['shuffle'] = mixed(.8, *[(norm(sweep(.08, 420 + 120 * k, 1200)) * env(int(.08 * SR), .002, .05), k * .1, .6, (k - 1.5) * .4) for k in range(4)])
    F['click'] = gm(120, ['xyl', 'pizz'], lambda s: (s.n('dr', 0, .1, 76, 100, 0), s.n('pizz', 0, .2, 'D5', 100, 0)), .2); F['key'] = gm(120, ['xyl'], lambda s: s.n('xyl', 0, .1, 'D5', 96, 0), .2)
    F['ready'] = mixed(2.6, (gm(150, ['tpt', 'hn', 'tbn', 'timp', 'str'], lambda s: (s.line(['tpt', 'hn'], 0, [('A4', .33), ('A4', .33), ('A4', .34), ('C#5', 1), ('E5', 1), ('A5', 1.4)], 112), [s.n('timp', k * .25, .3, 'A2', 60 + k * 4) for k in range(16)], [s.n('dr', k * .25, .1, 38, 40 + k * 4) for k in range(16)]), .7), 0, 1, 0))
    F['lose'] = mixed(4.4, (gm(104, ['mute', 'tbn', 'bsn', 'timp', 'pizz'], lambda s: (s.line(['mute', 'tbn'], 0, [('D4', .9), ('C#4', .9), ('C4', .9), ('B3', 2.6)], 112, 0, .95), s.line('bsn', 0, [('D3', .9), ('C#3', .9), ('C3', .9), ('B2', 2.6)], 100), s.n('timp', 2.7, 1, 'B2', 108), s.n('pizz', 5.6, .4, ['D3', 'D4'], 112)), 1), 0, 1, 0), (howl([(0, 'B4'), (.2, 'F#5'), (.6, 'F#5'), (1, 'B4')], 1.7, 5, .05, 2), 1.55, .4, 0))
    F['win'] = mixed(4.0, (gm(150, ['tpt', 'hn', 'tbn', 'timp', 'str', 'glk', 'tuba'], lambda s: (s.line(['tpt', 'hn', 'str'], 0, [('D4', 1), ('D4', .5), ('E4', .5), ('F#4', 1), ('A4', 1), ('D5', 3)], 114), s.n('tbn', 4, 2.8, ['D3', 'A3', 'F#3'], 108), s.n('tuba', 4, 2.8, 'D2', 104), [s.n('timp', 4 + k * .25, .3, 'D3', 70 + k * 4) for k in range(11)], s.n('dr', 4, 3, 49, 114), [s.n('glk', 4 + k * .25, .5, n, 96) for k, n in enumerate(['D5', 'F#5', 'A5', 'D6'])]), 1), 0, 1, 0), (bark('deep', 'D4'), 2.0, .8, -.2), (bark('mid', 'A4'), 2.2, .6, .3), (bark('high', 'D6'), 2.4, .3, 0))
    for k, (f, a, d) in enumerate((('4-169726-A-24.wav', None, .42), ('4-154443-A-24.wav', None, .42), ('2-123896-A-24.wav', None, .42))): # Triple T's coughs: real ones, sped up so he sounds little
        sr, x = wavfile.read(os.path.join(CLIPS, f)); e = np.convolve(np.abs(x.astype(float)), np.ones(900) / 900, 'same'); a = max(0, int(np.argmax(e > e.max() * .45)) / sr - .03); F[f'cough{k + 1}'] = pitch(clip(f, a, d), 1.32) * .9
    F['snore'] = pitch(clip('4-191297-A-28.wav', 0, 2.4), .9) * .7
    F['woof1'] = bark('deep', 'D4') * .8; F['woof2'] = bark('high', 'D6') * .6; F['woof3'] = bark('mid', 'A4') * .7
    F['howl'] = wet(mixed(1.9, (howl([(0, 'D4'), (.22, 'A4'), (.7, 'A4'), (1, 'E4')], 1.8, 5, .05, 2), 0, .8, 0), (howl([(0, 'A4'), (.25, 'D5'), (.7, 'D5'), (1, 'A4')], 1.6, 5.6, .05, 2), .12, .55, -.5), (howl([(0, 'D5'), (.2, 'F#5'), (.65, 'F#5'), (1, 'D5')], 1.4, 6, .05, 2), .22, .45, .5)), ROOM, .25) * .85  # the whole pack
    F['birds'] = mixed(1.2, *[(norm(sweep(.085, f0, f1, .7)) * env(int(.085 * SR), .008, .05), at, g, p) for at, f0, f1, g, p in [(0, 2300, 3300, .5, -.5), (.1, 2600, 3500, .5, -.4), (.34, 2900, 2200, .42, .5), (.45, 2500, 3400, .5, .4), (.72, 2300, 3300, .5, 0), (.82, 2700, 3600, .5, .1), (.92, 3000, 2300, .42, .2)]]) * .6  # little birds round a dizzy head
    F['whump'] = wet(mixed(1.5, (thud(.9, 52), 0, 1.1, 0), (thud(.5, 78), .05, .8, -.4), (thud(.5, 84), .09, .8, .4), (noise(.8, 80, 900) * np.exp(-T(.8) * 5), 0, .6, 0), (gm(120, ['timp'], lambda s: (s.n('timp', 0, .8, 'D2', 127, 0), s.n('dr', 0, .5, 49, 90, 0)), .6), 0, .8, 0)), ROOM, .3)  # three dogs land at once
    F['yahoo'] = wavfile.read(os.path.join(OUT, 'tools', 'yahoo.wav'))[1] / 32768  # Triple T's cheer when he bonks a dog
    F['tock'] = mixed(.12, (norm(sweep(.09, 760, 420, .6)) * env(int(.09 * SR), .001, .07), 0, .8, 0), (noise(.03, 900, 5000), 0, .25, 0))  # tennis ball on dirt
    F['whirr'] = norm(filt(noise(.7, 500, 2600), 'low', 2600) * (.55 + .45 * np.sin(2 * np.pi * 21 * T(.7))) * np.hanning(int(.7 * SR)) ** .7) * .5  # spinning frisbee
    F['spray'] = norm(noise(1.3, 1100, 8000) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 13 * T(1.3)))) * env(int(1.3 * SR), .04, .4)) * .5  # sprinkler
    F['slip'] = mixed(.62, (whistle(.42, 1500, 360, 1.3), 0, .55, 0), (thud(.2, 110), .4, .8, 0))  # slide whistle and a bump
    gap = .12; at = .3; sheet = [np.zeros((int(at * SR), 2))]; sheet[0][int(.1 * SR)] = 1.0; table = {}  # a single click at 0.1 s tells the game exactly where the sheet starts, whatever the decoder trimmed
    for k, x in F.items():
        x = st(np.asarray(x)); pk = np.abs(x).max(); x = x if pk <= 1 else x / pk; e = np.nonzero(np.abs(x).max(1) > .004)[0]; x = x[:e[-1] + int(.03 * SR)] if len(e) else x; f = min(len(x), int(.03 * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]
        table[k] = [round(at, 4), round(len(x) / SR, 4)]; sheet += [x, np.zeros((int(gap * SR), 2))]; at += len(x) / SR + gap; at = round(at * SR) / SR
    y = np.concatenate(sheet); mp3(y * .98, 'sfx.mp3', 96, peak=.98); print('sfx', f'{len(y) / SR:.1f}s', len(table)); return table

if '--sfx-only' in sys.argv: META = json.loads(open(os.path.join(OUT, 'js', 'sfx-map.js')).read().split('T3.MUSIC = ')[1].rstrip().rstrip(';')) # leave the music as it is
else: make_music()
if '--music-only' in sys.argv: sys.exit()
table = effects()
open(os.path.join(OUT, 'js', 'sfx-map.js'), 'w').write('/* Written by tools/make_audio.py: where each sound starts in audio/sfx.mp3 and how long it is, and the loop points of the music. */\nwindow.T3 = window.T3 || {};\nT3.SFX = ' + json.dumps(table) + ';\nT3.MUSIC = ' + json.dumps(META) + ';\n')
