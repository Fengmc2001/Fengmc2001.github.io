"""Prepare the public Genesis run for the portfolio. No weights or private logs."""
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
recording = ROOT / "public/physical-ai"
run = Path(sys.argv[1]) / "examples/validated_multistep_run"
recording.mkdir(parents=True, exist_ok=True)


def read(name):
    return json.loads((run / (name + ".json")).read_text(encoding="utf-8"))


frames = read("trajectory")
initial = read("initial")
timing = read("action-milestones")
rows = []
for frame in frames:
    pos = frame["positions"]
    b, y = pos["blue_block"], pos["yellow_block"]
    red = math.dist(initial["object_positions"]["red_block"], pos["red_block"])
    rows.append([frame["elapsed_s"], round(b[2]*1000, 3), round(y[2]*1000, 3),
                 round(math.dist(b[:2], y[:2])*1000, 4), round(red*1000, 6)])
# The renderer saves frame zero after the first 0.1-second step at 10 fps.
data = {"lead": round(initial["simulation_seconds"] - .1, 3),
        "start": [a["started_s"] for a in timing], "end": timing[-1]["ended_s"], "rows": rows}
output = ROOT / "src/data/physicalAI.json"
output.parent.mkdir(exist_ok=True)
output.write_text(json.dumps(data, separators=(",", ":")) + "\n")
shutil.copyfile(run / "initial.png", recording / "initial.png")
shutil.copyfile(run / "simulation.mp4", recording / "run.mp4")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "80.9", "-i",
                str(recording / "run.mp4"), "-q:v", "2", "-frames:v", "1", str(recording / "stack.jpg")], check=True)
