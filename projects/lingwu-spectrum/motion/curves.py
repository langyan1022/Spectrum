"""从舞姿提取可插值的矢量曲线。只保存曲线控制点、切向速度与舞台锚点。"""
import sys
import time
import struct
import gzip

import cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter, binary_dilation
from scipy.signal import find_peaks

from trace import project, review, names, sources

cv.setNumThreads(1)
destination = project / 'motion'
pad = 25


def smooth(x, sigma):
    return gaussian_filter1d(x, sigma, axis=0, mode='nearest')


def reliable(values, good, sigma=1.45):
    keep = np.flatnonzero(good)
    if not len(keep):
        raise ValueError('未能追踪位置')
    x = np.interp(np.arange(len(values)), keep, values[keep])
    return smooth(median_filter(x, 5, mode='nearest'), sigma)


def boundaries(a):
    return np.diff(np.r_[0, a, 0]).nonzero()[0].reshape(-1, 2)


def extend_edge(mask, edge, direction, max_depth, spread, shoes=None):
    # 只在取景边界和轮廓相交的位置延续切线。脚尖收圆，避免截断平口。
    for lo, hi in boundaries(mask[edge] > 99):
        if hi - lo < 3:
            continue
        x = (lo + hi) * .5
        a, b = max(0, lo - 4), min(mask.shape[1], hi + 4)
        old = np.where(mask[edge - 6 * direction, a:b] > 110)[0]
        dx = np.clip((x - a - old.mean()) / 6, -.66, .66) if len(old) else 0.
        r = min(max_depth, int(2.5 + (hi - lo) * spread))
        # 白狐引的近景下沿有时只拍到鞋面。用踝到前掌的方向接出绷直的鞋尖。
        slip = 0
        if shoes is not None and hi - lo < 30:
            nearest = shoes[np.argmin(np.abs(shoes[:, 0] - x))]
            if abs(nearest[0]-x) < 27:
                slip = nearest[1] * .61
            r = min(11, r)
        for k in range(1, r + 1):
            width = (hi - lo) * np.sqrt(1 - (k / (r + .25)) ** 2) * .5
            mid = x + k * dx + slip * (k/r)**1.55
            mask[edge + k * direction, round(mid-width):round(mid+width)] = 222


def extend(mask, key, shoes):
    h, w = mask.shape
    a = cv.copyMakeBorder(mask, pad, pad, pad, pad, cv.BORDER_CONSTANT)
    if key == 'trio':
        extend_edge(a.T, pad, -1, 18, .50)
        extend_edge(a.T, pad + w - 1, 1, 18, .50)
    else:
        extend_edge(a, pad, -1, 17, .72)
        extend_edge(a, pad + h - 1, 1, 16 if key == 'fox' else 6, .82 if key == 'fox' else .1, shoes)
    return a


def read_mask(key, n):
    path = review / key / f'{n:05}.png'
    return cv.imread(str(path), cv.IMREAD_GRAYSCALE)


def staging(key, poses):
    # 群舞使用中间舞者的头顶与裙底估计镜头推拉。长窗消除缩放，保留短时蹲起和踏步。
    h, w = read_mask(key, 0).shape
    n, dancers = poses.shape[:2]
    pose = poses.copy()
    pose[..., :2] *= (w, h)
    if dancers == 3:
        limits = []
        for i in range(n):
            a = read_mask(key, i)[:, w*2//5:w*3//5]
            y = np.flatnonzero((a > 145).sum(1) > 3)
            limits.append([y[0], y[-1]])
        top, base = np.array(limits, np.float32).T
        span = smooth(median_filter(base - top, 11), 6)
        size = 1045 / span
        floor = smooth(median_filter(base, 7), 3)
    else:
        top, span = 0, h
        size = np.full(n, 3.24 if key == 'fox' else 3.67)
        floor = np.full(n, h + 9 if key == 'fox' else h - 2)
    coords = np.empty((n, dancers, 5, 2))
    for j in range(dancers):
        people = pose[:, j]
        face = np.mean(people[:, [0, 7, 8], :2], axis=1)
        shoulder = np.mean(people[:, 11:13, :2], axis=1)
        hip = np.mean(people[:, 23:25, :2], axis=1)
        lane = w * .503 + (j - 1) * np.minimum(w * .34, .326 * span) if dancers == 3 else w * .5
        good = (abs(face[:, 0] - lane) < w * (.14 if dancers == 3 else .32)) & (
            face[:, 1] < top + .32 * span) & (face[:, 1] > -3) & (hip[:, 1] > shoulder[:, 1] + .1 * span)
        print(key, j, '肩胯可见', int(good.sum()), '/', n)
        for k, part in enumerate([face, shoulder, hip]):
            for axis in range(2):
                coords[:, j, k, axis] = reliable(part[:, axis], good)
        # 跨在身前时保留双手的先后顺序，遮挡时依靠邻近的可见动作。
        for k, joint in enumerate([16, 15]):
            wrist = people[:, joint]
            active = good & (wrist[:, 3] > .44) & (abs(wrist[:, 0] - hip[:, 0]) < span * .56)
            for axis in range(2):
                coords[:, j, 3+k, axis] = reliable(wrist[:, axis], active if active.any() else good, 1.16)
    center = np.full(n, w * .5) if dancers == 3 else smooth(coords[:, 0, 2, 0], 41)
    tracks = np.column_stack((center, floor, size))
    return tracks, coords


def project(points, transform):
    cx, ground, scale = transform
    return (points - (cx, ground)) * (scale, -scale)


def flow_image(key, index, cap, parts, shoes):
    mask = read_mask(key, index)
    h, w = mask.shape
    ok, bgr = cap.read()
    assert ok
    gray = cv.cvtColor(cv.resize(bgr, (w, h), interpolation=cv.INTER_AREA), cv.COLOR_BGR2GRAY)
    # 提取衣料上的亮褶。头顶至脖颈只留外形，不保存面部明暗。
    for head, shoulder, hip, *_ in parts:
        length = np.clip(hip[1] - head[1], h * .13, h * .5)
        cx, cy = np.round(head).astype(int)
        cv.ellipse(gray, (cx, cy), (round(length * .37), round(length * .39)), 0, 0, 360, 98, -1)
    a = extend(mask, key, shoes)
    gray = cv.copyMakeBorder(gray, pad, pad, pad, pad, cv.BORDER_REPLICATE)
    gray = cv.GaussianBlur(gray, (5, 5), 1.12)
    # 亮褶取局部差值，避免舞衣在灯下变亮时整块跳色。
    haze = cv.GaussianBlur(gray, (23, 23), 5.6)
    folds = cv.addWeighted(gray, 1.35, haze, -1.06, 66)
    light = cv.min(a, folds)
    contrast = cv.addWeighted(a, .55, cv.min(a, gray), .45, 0)
    return a, light, contrast


def loops(layer, threshold, area, epsilon):
    plane = cv.threshold(layer, threshold, 255, cv.THRESH_BINARY)[1]
    polys = cv.findContours(plane, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE)[0]
    for contour in polys:
        if cv.contourArea(contour) < area:
            continue
        p = cv.approxPolyDP(contour, epsilon, True)[:, 0]
        if len(p) > 2:
            yield p


def sample(layer, p):
    return cv.remap(layer, p.astype(np.float32).reshape(-1, 1, 2), None, cv.INTER_LINEAR,
                    borderMode=cv.BORDER_REPLICATE).reshape(-1, 2)


def shapes(past, current, ahead, prev, here, after, xy, flow):
    mask, light, _ = current
    # 前后时刻分别沿布料的运动方向对齐。这样既可抑制边缘跳点，也不会拖糊快速扬起的水袖。
    before = flow.calc(current[2], past[2], None) if current is not past else np.zeros_like(xy)
    later = flow.calc(current[2], ahead[2], None) if current is not ahead else np.zeros_like(xy)
    left, right = xy + before, xy + later
    def align(j):
        other = cv.addWeighted(cv.remap(past[j], left, None, cv.INTER_LINEAR), .5,
                               cv.remap(ahead[j], right, None, cv.INTER_LINEAR), .5, 0)
        return cv.GaussianBlur(cv.addWeighted(current[j], .61, other, .39, 0), (5, 5), .96)
    a, b = align(0), align(1)
    paths = []
    # 轻纱、实线、背光的深褶和迎光的绣边。不同姿势可以有不同数量的闭环和孔洞。
    for index, (layer, value, area, tol) in enumerate([(a, 78, 51, 1.16), (a, 182, 31, 1.02),
                                                       (b, 101, 41, 1.3), (b, 123, 31, 1.24)]):
        for p in loops(layer, value, area, tol):
            paths.append((index, p))
    points = np.vstack([p for _, p in paths]).astype(np.float32)
    v = points - pad
    speed = (project(v + sample(later, points), after) - project(v + sample(before, points), prev)) * .5
    # 坐标精度为半个舞台单位，速度为每帧一个舞台单位。
    pos = np.rint(project(v, here) * 2).astype('<i2')
    vel = np.rint(np.clip(speed, -127, 127)).astype('i1')
    header = np.array([kind * 8192 + len(p) for kind, p in paths], dtype='<u2')
    return header, pos, vel


def footprint(mask, people, transform):
    # 用髋部区分舞位。鞋尖被长裙遮住时，以垂到水面的裙边为准。
    x = people[:, 2, 0]
    scale = transform[2]
    edges = np.r_[0, np.round((x[:-1]+x[1:])*.5), mask.shape[1]].astype(int)
    floor = []
    for j, hip in enumerate(x):
        split = round(hip)
        for a, b in [(edges[j], split), (split, edges[j+1])]:
            zone = mask[:, a:b] > 136
            depth = np.flatnonzero(zone.sum(1) > 2)
            if not len(depth):
                floor.append((hip, transform[1]))
                continue
            base = depth[-1]
            region = zone[max(0, base-round(16/scale)):base+1]
            floor.append((a + np.where(region)[1].mean(), base))
    return project(np.array(floor), transform).reshape(len(x), 2, 2)


def ankles(key, poses, transforms, hips, hem, fps):
    # 前掌与踝关节按可见度接管裙边估计。以画面左右排序，转身时不交换水面上的两块接触区。
    h, w = read_mask(key, 0).shape
    ankle = poses[:, :, 27:29]
    toe = poses[:, :, 31:33]
    places = (.38*ankle[..., :2]+.62*toe[..., :2]) * (w, h)
    marks = np.array([project(p, t) for p, t in zip(places, transforms)])
    visible = np.minimum(ankle[..., 3], toe[..., 3])
    order = np.argsort(marks[..., 0], axis=-1)
    marks = np.take_along_axis(marks, order[..., None], 2)
    visible = np.take_along_axis(visible, order, 2)
    agree = (np.abs(marks[..., 0]-hips[:, :, None, 0]) < 345) & (np.abs(marks[..., 1]-hem[..., 1]) < 127)
    trust = np.clip((visible-.18)*1.7, 0, 1) * agree
    trust = np.nan_to_num(trust)
    mix = np.nan_to_num(marks[..., 0]) - hem[..., 0]
    feet = hem.copy()
    feet[..., 0] += smooth(np.clip(mix, -112, 112)*trust, fps*.055)
    # 仅使用相对抬脚高度，避免透视和追踪器的绝对高度误差把触地点抬离水面。
    height = np.nan_to_num(marks[..., 1])
    height -= height.min(axis=2, keepdims=True)
    feet[..., 1] += smooth(trust*np.clip(height-(hem[..., 1]-hem[..., 1].min(axis=2, keepdims=True)), -42, 42), fps*.066)
    return feet


def anchors(key, coords, transforms, feet, fps, poses):
    world = np.array([project(p, t) for p, t in zip(coords, transforms)])
    ground = smooth(median_filter(np.array(feet), (3, 1, 1, 1)), .069 * fps)
    # 身体在双足之间的投影和离地距离共同决定承重。一次完整的重心转移才触发水纹。
    hips = world[:, :, 2]
    ground = ankles(key, poses, transforms, hips, ground, fps)
    lo, hi = ground[:, :, 0], ground[:, :, 1]
    weight = (2 * hips[..., 0] - lo[..., 0] - hi[..., 0]) / np.maximum(63, hi[..., 0] - lo[..., 0])
    pressure = smooth(np.tanh(1.43 * weight + (lo[..., 1] - hi[..., 1]) * .046), fps * .107)
    step = np.zeros_like(pressure)
    for j, load in enumerate(pressure.T):
        rate = np.abs(np.gradient(load)) * fps
        sink = np.maximum(0, -np.gradient(hips[:, j, 1])) * fps / 77
        peaks = find_peaks(smooth(rate + .8 * sink, fps*.06), distance=round(.34*fps), height=.87)[0]
        events = np.minimum(len(load)-1, peaks + round(.085*fps))
        step[events, j] = 1
    ground[:, :, :, 1] = np.clip(ground[:, :, :, 1], -14, 190)
    return np.concatenate([world.reshape(*pressure.shape, -1), ground.reshape(*pressure.shape, 4),
                           pressure[..., None] * 1000, step.cumsum(0)[..., None]], axis=-1)


def refine(cues, fps):
    cues = np.rint(cues * 2) * .5
    # 扇面遮身、裙裾鼓起时，姿态模型偶尔把裙褶认成胯。用每位舞者自身的肩胯距离排除误识别。
    for lane in range(cues.shape[1]):
        row = cues[:, lane]
        span = np.hypot(row[:, 2] - row[:, 4], row[:, 3] - row[:, 5])
        typical = np.median(span)
        invalid = (span < .65 * typical) | (span > 1.31 * typical) | (row[:, 1] <= row[:, 3])
        # 去掉与异常检测混合的窗口边缘，避免从遮挡中出来时沿错误的胯位突然回弹。
        keep = np.flatnonzero(~binary_dilation(invalid, iterations=round(.17 * fps)))
        # 保留实际裙线和脚下落点。以两侧可信的身体位置接过越界的追踪点。
        for k in range(10):
            row[:, k] = smooth(np.interp(np.arange(len(row)), keep, row[keep, k]), fps * (.034 if k < 6 else .046))
        # 单侧裙边长期低垂会使承重向同一方向偏移，控制偏移量，同时保留原舞的不对称。
        bias = smooth(row[:, 14], fps * 2.25)
        row[:, 14] = np.clip(row[:, 14] - .54 * bias, -1000, 1000)
    return cues


def bake(key):
    data = np.load(review / key / 'track.npz')
    fps = float(data['fps'])
    poses = data['poses']
    n, dancers = poses.shape[:2]
    transforms, coords = staging(key, poses)
    video = cv.VideoCapture(str(sources[names.index(key)]), cv.CAP_FFMPEG, [cv.CAP_PROP_N_THREADS, 2])
    solver = cv.DISOpticalFlow_create(cv.DISOPTICAL_FLOW_PRESET_ULTRAFAST)
    solver.setFinestScale(1)
    solver.setGradientDescentIterations(8)
    chunk = bytearray()
    footfalls = []
    offsets = [0]
    start = time.monotonic()
    shoes = [None] * n
    if key == 'fox':
        ankle = poses[:, 0, 27:29, 0]
        front = poses[:, 0, 31:33, 0]
        width = read_mask(key, 0).shape[1]
        shoes = np.stack([ankle * width + pad, np.clip((front - ankle) * width, -18, 18)], axis=-1)
        shoes = smooth(np.nan_to_num(shoes), 1.3)
    current = flow_image(key, 0, video, coords[0], shoes[0])
    past = current
    xy = np.indices(current[0].shape, np.float32)[::-1].transpose(1, 2, 0).copy()
    for i in range(n):
        ahead = flow_image(key, i+1, video, coords[i+1], shoes[i+1]) if i+1 < n else current
        footfalls.append(footprint(current[0][pad:-pad, pad:-pad], coords[i], transforms[i]))
        h, p, v = shapes(past, current, ahead, transforms[max(0, i-1)], transforms[i],
                         transforms[min(n-1, i+1)], xy, solver)
        chunk.extend(struct.pack('<HH', len(h), len(p)))
        chunk.extend(h.tobytes())
        chunk.extend(p.tobytes())
        chunk.extend(v.tobytes())
        offsets.append(len(chunk))
        past, current = current, ahead
        if i % 500 == 0:
            print(key, i, n, '曲线字节数', len(chunk), '耗时', round(time.monotonic()-start, 2))
    video.release()
    cues = refine(anchors(key, coords, transforms, footfalls, fps, poses), fps)
    assert np.isfinite(cues).all() and np.abs(cues).max() < 16000
    with gzip.GzipFile(destination / (key + '.gz'), 'wb', compresslevel=6, mtime=0) as writer:
        writer.write(struct.pack('<4sIHH', b'LWS1', n, int(fps), dancers))
        writer.write(np.array(offsets, '<u4').tobytes())
        writer.write(np.rint(cues * 2).astype('<i2').tobytes())
        writer.write(chunk)
    print(key, '落脚次数', cues[-1, :, -1], '曲线数据', (destination / (key+'.gz')).stat().st_size)


if __name__ == '__main__':
    for name in sys.argv[1:] or names:
        bake(name)
