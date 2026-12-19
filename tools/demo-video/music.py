# 用代码合成一段轻音乐：柔和的钢琴琶音 + 长音铺底。纯标准库，输出单声道 WAV，混响在 ffmpeg 里加。
# 用法：python3 music.py 输出.wav 秒数
import math, sys, wave, array, random

SR = 44100
out, dur = sys.argv[1], float(sys.argv[2])
n = int(SR * dur)
buf = array.array('f', [0.0]) * n
random.seed(7)

BPM = 70
beat = 60 / BPM
bar = beat * 4
midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# I–vi–IV–V（C 大调，七和弦色彩），每个和弦两小节
CHORDS = [
    [48, 55, 60, 64, 67, 71],   # Cmaj7
    [45, 52, 57, 60, 64, 67],   # Am7
    [41, 48, 53, 57, 60, 64],   # Fmaj7
    [43, 50, 55, 59, 62, 69],   # G6/9
]
ARP = [0, 2, 3, 4, 5, 4, 3, 2]   # 每小节八分音符的取音顺序（和弦内序号）

def add_note(t0, m, length, amp):
    f = midi(m)
    i0 = int(t0 * SR); i1 = min(n, i0 + int(length * SR))
    harm = [(1, 1.0), (2, 0.35), (3, 0.12), (4, 0.05)]
    for i in range(i0, i1):
        t = (i - i0) / SR
        env = min(1.0, t / 0.008) * math.exp(-t * 2.2)
        s = 0.0
        for h, a in harm:
            s += a * math.exp(-t * h * 0.8) * math.sin(2 * math.pi * f * h * t)
        buf[i] += amp * env * s

def add_pad(t0, notes, length, amp):
    i0 = int(t0 * SR); i1 = min(n, i0 + int(length * SR))
    fs = [midi(m) for m in notes]
    for i in range(i0, i1):
        t = (i - i0) / SR
        env = min(1.0, t / 1.5) * min(1.0, (length - t) / 1.5)
        s = 0.0
        for f in fs:
            s += math.sin(2 * math.pi * f * t) + 0.3 * math.sin(2 * math.pi * f * 1.002 * t)
        buf[i] += amp * env * s / len(fs)

t = 0.0; k = 0
while t < dur:
    ch = CHORDS[k % len(CHORDS)]
    add_pad(t, [ch[0] - 12, ch[0], ch[2]], bar * 2 + 1.0, 0.10)
    for b in range(2):
        for j, idx in enumerate(ARP):
            tt = t + b * bar + j * beat / 2
            if tt >= dur: break
            vel = 0.16 if j == 0 else 0.10 + random.uniform(-0.015, 0.015)
            add_note(tt + random.uniform(0, 0.012), ch[idx] + (12 if idx >= 4 and b == 1 else 0), 2.6, vel)
        # 每小节第一拍加一个低音
        add_note(t + b * bar, ch[0] - 12, 3.0, 0.14)
    t += bar * 2; k += 1

# 头尾淡入淡出，归一化
peak = max(abs(x) for x in buf) or 1
fade_in, fade_out = int(2 * SR), int(4 * SR)
w = wave.open(out, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
pcm = array.array('h', [0]) * n
for i in range(n):
    g = min(1.0, i / fade_in, (n - i) / fade_out)
    pcm[i] = int(max(-1, min(1, buf[i] / peak * 0.8 * g)) * 32767)
w.writeframes(pcm.tobytes()); w.close()
