"""Fast local export using Chromium WebCodecs. Supply one or more show numbers."""
import subprocess, time, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from build import ROOT, TITLES, build
from render import receiver
from types import SimpleNamespace


# Use the same loopback-only server as render.py. Unlike JPEG transport, encoded
# video uses one Annex B chunk per frame, in real-time mode without B frames.
STREAM="""async (canvas, [fps,N])=>{
 const config={codec:'avc1.64002a',width:canvas.width,height:canvas.height,framerate:fps,bitrate:20500000,
    avc:{format:'annexb'},latencyMode:'realtime',hardwareAcceleration:'prefer-hardware'};
 if(!(await VideoEncoder.isConfigSupported(config)).supported)config.hardwareAcceleration='no-preference';
 let queued=0, completed=0, err=null, blobs=[];
 const enc=new VideoEncoder({error:e=>{err=e},output:(chunk)=>{
   let bytes=new Uint8Array(chunk.byteLength);
   chunk.copyTo(bytes);
   blobs.push(bytes);
 }});
 enc.configure(config);
 const gl=canvas.getContext('webgl2');
 const info=gl.getExtension('WEBGL_debug_renderer_info');
 console.log(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'webgl', config.hardwareAcceleration);
 for(let i=0;i<N;i++){
    window.render(i/fps);
    if(gl.isContextLost()) throw new Error('Lost context');
    const frame=new VideoFrame(canvas,{timestamp:Math.round(1e6*i/fps),duration:Math.round(1e6/fps)});
    enc.encode(frame,{keyFrame:i%(2*fps)===0});frame.close();
    if(i%16===15||i===N-1){
       await enc.flush();
       if(err)throw err;
       if(blobs.length===0) throw Error('No data');
       let body=new Blob(blobs,{type:'application/octet-stream'});
       completed+=blobs.length;blobs=[];
       const resp=await fetch(location.pathname,{method:'POST',body,headers:{Frame:String(queued++)}});
       if(!resp.ok)throw Error('Write error '+resp.status);
    }
 }
 enc.close();
 if(completed!==N) throw Error('Frame count mismatch '+completed);
 return completed;
}"""

def encode(browser, key, test=False):
    import render
    build(key)
    render.PAGE=ROOT / 'players' / (key+'.html')
    args=SimpleNamespace(width=1920,height=1080,fps=6,query='?capture=1')
    title=TITLES[key][0]
    folder=ROOT/('qa' if test else 'films')
    folder.mkdir(exist_ok=True)
    output=folder / (key+'-'+title+'.mp4')
    score=ROOT / 'sound' / (key+'.wav')
    if not score.exists(): score=score.with_suffix('.mp3')
    n=192 if test else 1440
    start=time.monotonic()
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        temp=Path(tmp)/'video.h264'
        page=browser.new_page(viewport={'width':1920,'height':1080})
        page.on('pageerror',lambda e:print('ERROR',str(e)[:1000]))
        page.on('console',lambda msg:print(msg.text[:200]) if msg.type=='log' else None)
        with temp.open('wb') as f, receiver(args,f,(n+15)//16, compressed=True) as url:
            page.goto(url)
            if not page.evaluate("!!window.ready"):
                raise RuntimeError(page.locator('#err').text_content())
            page.locator('canvas').evaluate(STREAM,[60,n])
        page.close()
        final=Path(tmp)/'out.mp4'
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-r','60','-f','h264','-i',str(temp),
                         '-i',str(score),'-c:v','copy','-c:a','aac','-b:a','256k','-t',str(n/60),
                         '-movflags','+faststart',str(final)],check=True)
        final.replace(output)
        print('Saved',output.name,round(time.monotonic()-start,1),'s')

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome', headless=True, args=[
            '--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling',
            '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
        for k in sys.argv[1:] or TITLES:
            if k != "--test": encode(browser, k, "--test" in sys.argv)
        browser.close()
