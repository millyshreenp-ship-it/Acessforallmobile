# Redraws the launcher icons in place (needs Pillow).
import glob, os, re
from PIL import Image, ImageDraw
res = os.path.join(os.path.dirname(__file__), '..', 'android', 'app', 'src', 'main', 'res')
BG, FG = '#14213d', '#ffc83d'
for f in glob.glob(res + '/mipmap-*/ic_launcher*.png'):
    size = Image.open(f).size[0]
    im = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0) if 'foreground' in f else BG)
    d = ImageDraw.Draw(im)
    d.ellipse((452, 270, 572, 390), fill=FG)
    for line in ([(330, 440), (694, 440)], [(512, 440), (512, 590)], [(410, 750), (512, 590), (614, 750)]):
        d.line(line, fill=FG, width=60, joint='curve')
        for x, y in line: d.ellipse((x - 30, y - 30, x + 30, y + 30), fill=FG)
    im.resize((size, size), Image.LANCZOS).save(f)
x = res + '/values/ic_launcher_background.xml'
s = open(x).read()
open(x, 'w').write(re.sub(r'#[0-9A-Fa-f]{6,8}', BG, s))
