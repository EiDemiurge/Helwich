"""Run ./bench on all cores. Same arguments as bench, plus jobs=N (default: cores - 1).

Splits every bot's nights into seed ranges, runs them as separate bench processes,
then has bench add the parts back up (merge=). The report matches a single run
exactly; only the time line differs (wall time here, not one process's clock).
rules= and every switch pass through; rec= runs in the merging process, after the report.

    python pbench.py n=250 bots=7 vbar=850 s0=100000 sealed=1
"""
import os
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
CHUNKS_PER_JOB = 3   # more chunks than workers, so a slow chunk doesn't hold up the end
MIN_CHUNK = 5        # nights; below this, process start and calibration cost too much


def find_bench():
    for name in ("bench.exe", "bench"):
        path = os.path.join(HERE, name)
        if os.path.isfile(path):
            return path
    sys.exit("pbench: no bench binary next to pbench.py; build it first (see README.md)")


def main(argv):
    opts = {"n": 100, "s0": 1000, "bots": 7}   # bench.c defaults
    jobs = max(1, (os.cpu_count() or 2) - 1)
    passthru = []
    for a in argv:
        key, _, val = a.partition("=")
        if key == "jobs":
            jobs = int(val)
        elif key in opts:
            opts[key] = int(val)
        else:
            passthru.append(a)
    bench = find_bench()
    if jobs == 1 or any(a.startswith(("verb=", "out=", "merge=")) for a in passthru):
        return subprocess.call([bench] + argv)

    n, s0 = opts["n"], opts["s0"]
    bots = [b for b in range(7) if opts["bots"] >> b & 1]
    pieces = max(1, min(n // MIN_CHUNK, -(-jobs * CHUNKS_PER_JOB // max(1, len(bots)))))
    chunks = []   # (bot, first seed, nights), in merge order: bot, then seed
    for b in bots:
        start = 0
        for k in range(pieces):
            size = n // pieces + (k < n % pieces)
            if size:
                chunks.append((b, s0 + start, size))
            start += size

    child_env = {k: v for k, v in os.environ.items() if k != "DUMP"}
    t0 = time.time()
    with tempfile.TemporaryDirectory(prefix="pbench-") as tmp:
        def run(i):
            b, s, size = chunks[i]
            part = os.path.join(tmp, f"{i:04d}.part")
            cmd = [bench, *passthru, f"n={size}", f"s0={s}", f"bots={1 << b}", f"out={part}"]
            r = subprocess.run(cmd, env=child_env, capture_output=True, text=True)
            if r.returncode:
                sys.exit(f"pbench: chunk {chunks[i]} failed:\n{r.stderr}")
            return part

        with ThreadPoolExecutor(jobs) as pool:
            parts = list(pool.map(run, range(len(chunks))))
        sys.stdout.flush()
        code = subprocess.call([bench, *passthru, f"s0={s0}", "merge=" + ",".join(parts)])   # s0: rec= plays chosen seeds again
    print(f"  time {time.time() - t0:.0f}s wall, {jobs} jobs, {len(chunks)} chunks", flush=True)
    return code


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
