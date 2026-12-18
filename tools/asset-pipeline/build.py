"""Batch carve the six approved orthographic source sheets and check strips."""
from pathlib import Path
import shutil
import subprocess
import sys
from check import check

root = Path(__file__).resolve().parents[2]
out = root / "assets" / "vehicles"
report = root / "test-results" / "carve"
report.mkdir(parents=True, exist_ok=True)
slicer = root / "tools" / "sprite-stacking" / "scripts" / "views_to_slices.py"
for model in ["plum","swallow","tide","blaze","meteor","pine"]:
    path = out / (model+".png")
    subprocess.run([sys.executable,str(slicer),str(out / (model+"-views.png")),str(path),
                    "--order","reading","--top-nose","down","--slices","28","--bevel","1",
                    "--html",str(report/(model+".html")),"--preview",str(report/(model+".png"))],check=True)
    check(path,28)
    shutil.copyfile(path,root/"apps"/"client"/"public"/path.name)
