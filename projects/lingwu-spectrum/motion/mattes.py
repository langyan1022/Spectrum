from pathlib import Path
import sys
import time

import cv2 as cv
import numpy as np
import onnxruntime as ort

project = Path(__file__).resolve().parents[1]
sources = sorted((project.parents[1] / "originals" / "跳舞video").glob("*.mp4"))
model = project.parent / "feitian-spectrum" / ".review" / "human.onnx"
names = ['fox', 'trio', 'fan']


def track(index, threads):
    cv.setNumThreads(1)
    options = ort.SessionOptions()
    options.intra_op_num_threads = threads
    options.inter_op_num_threads = 1
    options.add_session_config_entry('session.intra_op.allow_spinning', '0')
    network = ort.InferenceSession(str(model), sess_options=options, providers=['CPUExecutionProvider'])
    cap = cv.VideoCapture(str(sources[index]), cv.CAP_FFMPEG, [cv.CAP_PROP_N_THREADS, 3])
    assert cap.isOpened(), sources[index]
    total = int(cap.get(cv.CAP_PROP_FRAME_COUNT))
    folder = project / '.review' / names[index]
    folder.mkdir(exist_ok=True, parents=True)
    states = [np.zeros((1,1,1,1), np.float32) for _ in range(4)]
    ratio = np.array([1.0], np.float32)
    fields = [key.name for key in network.get_inputs()]
    outputs = [key.name for key in network.get_outputs()][1:]
    start = time.monotonic()
    size = [(576, 328), (336, 592), (544, 312)][index]
    areas = []
    for i in range(total):
        ok, bgr = cap.read()
        assert ok, (sources[index], i)
        rgb = cv.cvtColor(cv.resize(bgr, size, interpolation=cv.INTER_AREA), cv.COLOR_BGR2RGB)
        data = np.ascontiguousarray(rgb.transpose(2,0,1)[None], dtype=np.float32) / 255
        mask, *states = network.run(outputs, dict(zip(fields, (data, *states, ratio))))
        matte = np.uint8(np.clip(mask[0,0] * 255., 0., 255.))
        assert cv.imwrite(str(folder/f'{i:05}.png'), matte, [cv.IMWRITE_PNG_COMPRESSION,1])
        areas.append(round(cv.mean(matte)[0]/255,4))
        if i in (0, 30,100) or i % 450 == 0 or i+1 == total:
            print(names[index],i+1,'/',total,round(time.monotonic()-start,2),'s', min(areas),max(areas))
    assert not cap.read()[0]
    cap.release()
    np.save(folder / "areas.npy", np.array(areas))


if __name__ == '__main__':
    for n in sys.argv[2:]:
        track(int(n), int(sys.argv[1]))
