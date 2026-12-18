"""Validate a horizontal RGBA stack. Usage: python tools/asset-pipeline/check.py file.png 28"""
import sys
from pathlib import Path
from PIL import Image

def check(path, layers):
    with Image.open(path) as im:
        if im.mode != 'RGBA' or layers < 2 or im.width % layers:
            raise ValueError("expected an RGBA strip divisible by the layer count")
        w, h = im.width // layers, im.height
        bounds = [im.crop((i*w,0,(i+1)*w,h)).getchannel("A").getbbox() for i in range(layers)]
        if None in bounds:
            raise ValueError("empty slice: "+str(bounds.index(None)))
        print(Path(path).name, w, h, layers, "layers OK")

if __name__ == "__main__":
    check(sys.argv[1], int(sys.argv[2]))
