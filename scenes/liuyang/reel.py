"""Cut a 24-second reel from the ten local masters and an original score."""
from build import ROOT
from pathlib import Path

import subprocess

# Two complementary views for the first and third shows. Time is given in frames.
edits = [(1,6.07,69),(1,23.34,81),(2,24.97,129),(3,5.74,88),(3,17.97,62),
         (4,5.28,129),(5,5.45,123),(6,16.94,147),(7,17.69,146),(8,6.31,121),
         (9,7.42,120),(10,17.95,225)]
assert sum(c[2] for c in edits)==1440
ff = ['ffmpeg','-nostdin','-v','error','-y']
score=ROOT/'sound/10.wav'
if not score.exists(): score=score.with_suffix('.mp3')
work=ROOT/'qa'/'reel-cuts'
work.mkdir(exist_ok=True,parents=True)
if __name__=='__main__':
    with (work/'list.txt').open('w') as f:
        for i,(key,start,n) in enumerate(edits):
            title=f'{i:02}.mp4'
            movie,=list((ROOT/'films').glob(f'{key:02}-*.mp4'))
            flt='scale=1280:720:flags=lanczos,format=yuv420p'
            if i==0: flt+=',fade=in:st=0:d=0.12'
            if i==len(edits)-1: flt+=',fade=out:st=3.14:d=0.6'
            subprocess.run(ff+['-threads','4','-filter_threads','3','-ss',str(start),'-i',str(movie),'-an','-vf',flt,
                '-frames:v',str(n),'-r','60','-c:v','libx264','-threads','6','-crf','16','-preset','veryfast',
                '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',str(work/title)],check=True)
            print('file '+title,file=f)
            print('duration %.9f' % (n / 60),file=f)
            print('Cut',i+1,n,flush=True)
    subprocess.run(ff+['-f','concat','-safe','0','-i','list.txt','-i',str(score),
        '-c:v','copy','-c:a','aac','-b:a','224k','-movflags','+faststart','reel.mp4'],cwd=work,check=True)
    (work/'reel.mp4').replace(ROOT/'浏阳烟花十景·先导片.mp4')
