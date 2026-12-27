"""Decode the films, check both streams and capture poster frames at full resolution."""
from pathlib import Path
import json, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
from build import ROOT

POSTER_TIME=[23.64,25.9,5.7,18.86,7.25,18.6,19.47,19.2,8.16,19.75]
def run(cmd):
    p=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
    if p.stderr: raise ValueError(p.stderr.decode(errors="replace")[:320])
    return p.stdout

def inspect_one(key):
    movie,=list((ROOT/'films').glob(key+'-*.mp4'))
    streams=json.loads(run(['ffprobe','-v','error','-show_streams','-of','json',str(movie)]))['streams']
    v,= [s for s in streams if s['codec_type']=='video']
    a,= [s for s in streams if s['codec_type']=='audio']
    d=32 if int(key)<3 else 24
    assert v['codec_name']=='h264' and a['codec_name']=='aac',key
    assert (v['width'],v['height'],v['avg_frame_rate'])==(1920,1080,'60/1'),v
    assert int(v['nb_frames'])==d*60 and abs(float(v['duration'])-d)<.01, v
    assert abs(float(a['duration'])-d)<.04 and a['channels']==2, a
    ff=['ffmpeg','-v','error','-nostdin','-threads','4']
    run(ff+['-i',str(movie),'-map','0:v','-map','0:a','-f','null','-'])
    run(ff+['-y','-ss',str(POSTER_TIME[int(key)-1]),'-i',str(movie),'-frames:v','1','-q:v','2',str(ROOT/'covers'/(key+'.jpg'))])
    print(movie.name,v['nb_frames'],v['duration'],a['duration'],flush=True)
    return dict(file=movie.name,frames=int(v['nb_frames']),duration=d,bytes=movie.stat().st_size,
                audio_seconds=float(a['duration']),size=[v['width'],v['height']],fps=60)

def contact(movies):
    out=Image.new('RGB',(1440,5*462+44),'#070c17')
    pen=ImageDraw.Draw(out)
    fontpath=next((p for p in [Path('C:/Windows/Fonts/msyh.ttc'),Path('C:/Windows/Fonts/simhei.ttf'),Path('/System/Library/Fonts/PingFang.ttc')] if p.exists()),None)
    font=ImageFont.truetype(str(fontpath),25) if fontpath else ImageFont.load_default()
    for i,m in enumerate(movies):
        x,y=24+(i%2)*708,23+(i//2)*462
        key=m['file'][:2]
        with Image.open(ROOT/'covers'/(key+'.jpg')) as im:
            out.paste(im.resize((684,385),Image.Resampling.LANCZOS),(x,y))
        pen.text((x,y+397),key+'   '+(m['file'][3:-4] if fontpath else ''),font=font,fill='#f5e1bc')
        pen.text((x+601,y+397),'00:'+str(m['duration']),font=font,fill='#9facbe')
    out.save(ROOT/'十景.jpg',quality=93,subsampling=0)
    out.resize((800,1308),Image.Resampling.LANCZOS).save(ROOT/'qa'/'overview.jpg',quality=92)
if __name__=='__main__':
    (ROOT/'qa').mkdir(exist_ok=True)
    (ROOT/'covers').mkdir(exist_ok=True)
    data=[inspect_one(f"{i:02}") for i in range(1,11)]
    (ROOT/'qa'/'films.json').write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf8')
    contact(data)
