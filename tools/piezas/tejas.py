import glob,os,sys,subprocess
from PIL import Image,ImageChops
P=sys.argv[1];F=sys.argv[2];os.makedirs(P,exist_ok=True)
T={'mapa':'#dcf3b0','pago':'#ffe08a','campana':'#ffc7a1','soporte':'#f3e3c3'}
def marco(fs,m):
    a=fs[0].getchannel('A')
    for f in fs[1:]: a=ImageChops.lighter(a,f.getchannel('A'))
    x0,y0,x1,y1=a.getbbox();w=max(x1-x0,y1-y0)*m;cx,cy=(x0+x1)/2,(y0+y1)/2;return tuple(int(v) for v in(cx-w/2,cy-w/2,cx+w/2,cy+w/2))
for n in sys.argv[3].split(','):
    fs=[Image.open(f).convert('RGBA') for f in sorted(glob.glob(f'f/{n}-??.png'))];fs=fs if n in T else fs[:1];b=marco(fs,1.16 if n in T else 1.03)
    fs[0].crop(b).resize((420,420),Image.LANCZOS).save(f'{P}/{n}.webp',quality=86,method=6)
    if n in T:
        os.makedirs('v',exist_ok=True)
        for i,f in enumerate(fs):
            t=Image.new('RGBA',(480,480),T[n]);t.alpha_composite(f.crop(b).resize((480,480),Image.LANCZOS));t.convert('RGB').save(f'v/{n}-{i:02d}.png')
        subprocess.run([F,'-y','-loglevel','error','-framerate','24','-i',f'v/{n}-%02d.png','-c:v','libx264','-preset','slow','-crf','24','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-movflags','+faststart',f'{P}/{n}.mp4'],check=True)
    print(n,[os.path.getsize(x)//1024 for x in glob.glob(f'{P}/{n}.*')])
