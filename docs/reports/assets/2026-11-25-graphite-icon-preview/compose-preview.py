"""Compose review-only icon sizes and a launcher mockup; never export production icons."""
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
FONT = '/System/Library/Fonts/STHeiti Medium.ttc'
font = lambda size: ImageFont.truetype(FONT, size)
board = Image.new('RGB', (1400, 1050), '#f5f5f4')
draw = ImageDraw.Draw(board)
draw.text((56, 42), 'Dravion · 黑灰渐变', font=font(36), fill='#171717')
draw.text((56, 98), '设计预览 / 保留原 D 轮廓与斜切笔画', font=font(20), fill='#737373')
colors = ['#eaeaea', '#202020']
ids = ['graphite-d', 'graphite-dark']
labels = [('A  黑灰 D', 'D 本身由深黑过渡到石墨灰'), ('B  T3 黑底方向', '深黑底板，银灰 D 渐变')]
for i, name in enumerate(ids):
    x = 40 + i * 680
    draw.rounded_rectangle((x, 158, x+640, 718), radius=26, fill=colors[i])
    icon = Image.open(HERE/(name+'-1024.png')).convert('RGBA')
    image = icon.resize((450,450),Image.Resampling.LANCZOS)
    board.paste(image,(x+95,172),image)
    text = '#242424' if i == 0 else '#ededed'
    muted = '#6b6b6b' if i == 0 else '#aaaaaa'
    draw.text((x+34,628),labels[i][0],font=font(28),fill=text)
    draw.text((x+34,675),labels[i][1],font=font(18),fill=muted)
    draw.text((x+4,746),'小尺寸 · 浅色 / 深色背景',font=font(19),fill='#555555')
    for row, background in enumerate(['#ffffff','#303132']):
        top=785+row*96
        draw.rounded_rectangle((x,top,x+640,top+84),radius=16,fill=background)
        for k,size in enumerate([24,32,48,64]):
            left=x+36+k*150
            thumb=icon.resize((size,size),Image.Resampling.LANCZOS)
            board.paste(thumb,(left,top+(84-size)//2),thumb)
            draw.text((left+size+12,top+32),str(size),font=font(16),fill='#777777' if row==0 else '#c5c5c5')
draw.text((44,1001),'仅预览，尚未替换应用图标',font=font(17),fill='#737373')
board.save(HERE/'preview-board.png')

source=HERE/'user-launcher-reference.png'
shot=Image.open(source).convert('RGB')
context=Image.new('RGB',(880,300),'#f5f5f4')
d=ImageDraw.Draw(context)
d.text((24,18),'启动器位置合成预览 · 非安装截图',font=font(22),fill='#282828')
for i,name in enumerate(ids):
    changed=shot.copy()
    paint=ImageDraw.Draw(changed)
    paint.rectangle((40,93,70,124),fill=shot.getpixel((76,105)))
    icon=Image.open(HERE/(name+'-1024.png')).convert('RGBA').resize((32,32),Image.Resampling.LANCZOS)
    changed.paste(icon,(39,92),icon)
    crop=changed.crop((10,72,338,170)).resize((410,123),Image.Resampling.LANCZOS)
    context.paste(crop,(20+i*440,94))
    d.text((24+i*440,244),labels[i][0],font=font(22),fill='#333333')
context.save(HERE/'launcher-mockup.png')

inputs=[ROOT/'assets/brand/png/dravion-app-icon@2x.png',ROOT/'platforms/desktop/Assets/AppIcon.icns',Path('/Applications/Dravion.app/Contents/Resources/icon.icns')]
record={'status':'preview-awaiting-user-choice','productionResourcesWritten':False,
        'currentIconSHA256':{str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in inputs},
        'reference':{'project':'pingdotgg/t3code','path':'assets/prod/black-macos-1024.png','usage':'Visual reference only; original Dravion paths are used for the proposals.'},
        'previews':{}}
for name in ids:
    p=HERE/(name+'-1024.png');im=Image.open(p)
    assert im.size==(1024,1024) and im.mode=='RGBA'
    assert all(im.getpixel(point)[3]==0 for point in [(0,0),(1023,0),(0,1023),(1023,1023)])
    record['previews'][name]={'size':im.size,'mode':im.mode,'transparentCorners':True,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
(HERE/'validation.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
print('Preview board, launcher mockup and two 1024px proposals generated.')
