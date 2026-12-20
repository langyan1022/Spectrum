"""本地追踪三支舞。原片、分割缓存和姿态检测模型都不进入播放器。"""
from pathlib import Path
import sys
import time
import cv2 as cv
import numpy as np

project = Path(__file__).resolve().parents[1]
review = project / '.review'
models = project.parent / 'feitian-spectrum' / '.review'
sources = sorted((project.parents[1] / 'originals' / '跳舞video').glob('*.mp4'))
names = ['fox', 'trio', 'fan']


def capture(index):
    import mediapipe as mp

    key = names[index]
    video = cv.VideoCapture(str(sources[index]), cv.CAP_FFMPEG, [cv.CAP_PROP_N_THREADS, 2])
    assert video.isOpened()
    fps = video.get(cv.CAP_PROP_FPS)
    n = int(video.get(cv.CAP_PROP_FRAME_COUNT))
    # 扇舞第 6491 帧切到平台片尾。
    n = min(n, 6491) if key == 'fan' else n
    dancers = 3 if key == 'trio' else 1
    poses = np.full((n, dancers, 33, 4), np.nan, np.float32)
    detector = mp.tasks.vision.PoseLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(models / 'dance.task')),
        running_mode=mp.tasks.vision.RunningMode.VIDEO, num_poses=dancers,
        min_pose_detection_confidence=.26, min_pose_presence_confidence=.29, min_tracking_confidence=.45)
    folder = review / key
    folder.mkdir(exist_ok=True)
    cache = (folder / 'areas.npy').exists() and all((folder / f'{i:05}.png').exists() for i in range(n))
    if not cache:
        import onnxruntime as ort
        options = ort.SessionOptions()
        options.intra_op_num_threads = 4
        options.inter_op_num_threads = 1
        options.add_session_config_entry('session.intra_op.allow_spinning', '0')
        net = ort.InferenceSession(str(models / 'human.onnx'), options, providers=['CPUExecutionProvider'])
        state = [np.zeros((1, 1, 1, 1), np.float32) for _ in range(4)]
        mask_size = [(576, 328), (336, 592), (544, 312)][index]
        areas = []
    start = time.monotonic()
    # 三人的肩袖常互相遮挡。分别裁出三条舞位，避免追踪器只返回最靠前的领舞。
    detector.num_poses = 1
    trackers = [mp.tasks.vision.PoseLandmarker.create_from_options(detector) for _ in range(dancers)]
    try:
        for i in range(n):
            ok, frame = video.read()
            assert ok, (key, i)
            if not cache:
                small = cv.cvtColor(cv.resize(frame, mask_size, interpolation=cv.INTER_AREA), cv.COLOR_BGR2RGB)
                data = np.ascontiguousarray(small.transpose(2, 0, 1)[None], dtype=np.float32) / 255
                _, alpha, *state = net.run(None, dict(zip([j.name for j in net.get_inputs()],
                                                          [data, *state, np.ones(1, np.float32)])))
                matte = np.uint8(np.clip(alpha[0, 0] * 255., 0., 255.))
                areas.append(matte.mean() / 255)
                assert cv.imwrite(str(folder / f'{i:05}.png'), matte)
            if dancers == 3:
                matte = cv.imread(str(folder / f'{i:05}.png'), cv.IMREAD_GRAYSCALE)
                y = np.where(matte > 151)[0]
                extent = (y.max() - y.min()) / matte.shape[0]
                scale = extent * frame.shape[0] / frame.shape[1]
                top = max(0, y.min() / matte.shape[0] - extent * .12)
                bottom = min(1, y.max() / matte.shape[0] + extent * .11)
                distance = min(.34, .335 * scale)
                windows = [(.506 + s * distance, min(.188, scale * .198), top, bottom) for s in [-1, 0, 1]]
            else:
                windows = [(.5, .5, 0, 1)]
            for j, (cx, radius, top, bottom) in enumerate(windows):
                l, r = max(0, cx - radius), min(1, cx + radius)
                h, w = frame.shape[:2]
                crop = frame[round(top * h):round(bottom * h), round(l * w):round(r * w)]
                image = cv.resize(crop, (768, 438), interpolation=cv.INTER_AREA) if dancers == 1 else crop
                img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv.cvtColor(image, cv.COLOR_BGR2RGB))
                result = trackers[j].detect_for_video(img, round(1000 * i / fps))
                if result.pose_landmarks:
                    poses[i, j] = [(l + p.x * (r-l), top + p.y * (bottom-top), p.z * (r-l), p.visibility)
                                   for p in result.pose_landmarks[0]]
            if i % 600 == 0:
                print(key, i, n, round(time.monotonic() - start, 2), 's')
    finally:
        for tracker in trackers:
            tracker.close()
        video.release()
    if not cache:
        np.save(folder / 'areas.npy', areas)
    np.savez(folder / 'track.npz', poses=poses, fps=fps)
    print(key, '总帧数', n, '有效人数分布', np.bincount(np.isfinite(poses[:, :, 0, 0]).sum(1)))


if __name__ == '__main__':
    cv.setNumThreads(1)
    for name in sys.argv[1:] or names:
        capture(names.index(name))
