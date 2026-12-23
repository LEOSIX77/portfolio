"""STL（張開狀態、單位 mm）轉成 play/clip/model.bin。用法：python tools/clip_model.py 檔案.stl"""
import sys, pathlib, numpy as np
b = open(sys.argv[1], 'rb').read()
n = int.from_bytes(b[80:84], 'little')
V = np.frombuffer(b[84:], dtype=np.dtype([('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')]), count=n)['v'].astype(float)
fn = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0])
area = np.linalg.norm(fn, axis=1); keep = area > 1e-9
V, fn, area = V[keep], fn[keep], area[keep]; n = len(V)
un = fn / area[:, None]
_, pid = np.unique(np.round(V.reshape(-1, 3), 3), axis=0, return_inverse=True); pid = pid.reshape(-1)
face = np.repeat(np.arange(n), 3); order = np.argsort(pid, kind='stable')
starts = np.r_[0, np.flatnonzero(np.diff(pid[order])) + 1, len(order)]
N = np.zeros((n * 3, 3)); cos = np.cos(np.radians(32))
for s, e in zip(starts[:-1], starts[1:]):          # 夾角小於 32 度的面才平滑
    c = order[s:e]; f = face[c]; w = (un[f] @ un[f].T) > cos
    m = w @ fn[f]; N[c] = m / np.linalg.norm(m, axis=1)[:, None]
p = np.round(V.reshape(-1, 3) * 500).astype('<i2'); q = np.round(N * 127).astype('i1')
u, ix = np.unique(np.c_[p, q], axis=0, return_inverse=True); ix = ix.reshape(-1)
assert len(u) < 65536
out = pathlib.Path(__file__).resolve().parent.parent / 'play/clip/model.bin'
out.write_bytes(np.array([len(u), len(ix)], '<u4').tobytes() + u[:, :3].astype('<i2').tobytes() + ix.astype('<u2').tobytes() + u[:, 3:].astype('i1').tobytes())
print(len(u), 'vertices', n, 'triangles', out.stat().st_size, 'bytes')
