# fin.py pc|cel : cuadros intermedios, color, bucle corto y video final
import sys,subprocess,os,cv2,numpy as np
from concurrent.futures import ProcessPoolExecutor
k=sys.argv[1];K,CAM,sal,crf,mx=dict(pc=('kp/','cam-pc.json','intro',27,'4200k'),cel=('kc/','cam-cel.json','intro-v',28,'2200k'))[k];T=f'y{k}/';os.makedirs(T,exist_ok=True);R=2/3;N=331;F=8  # ritmo del vuelo, cuadros y fundido
def tanda(i):
    a=[t for t in range(i*8,min(N,i*8+8))]
    if all(os.path.exists(f'{T}{t:04d}.png') for t in a): return
    subprocess.run([sys.executable,'entre.py',K,CAM,'5',T,str(a[0]),str(a[-1]+1),str(R)],check=True,stdout=subprocess.DEVNULL)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e: list(e.map(tanda,range(-(-N//8))))
    c=open('color.txt').read().strip();f=24
    vf=f"[0]{c},split[a][b];[a]trim=start_frame={F}:end_frame={N-F},setpts=PTS-STARTPTS[m];[b]split[c][d];[c]trim=start_frame={N-F}:end_frame={N},setpts=PTS-STARTPTS[t];[d]trim=start_frame=0:end_frame={F},setpts=PTS-STARTPTS[p];[t][p]blend=all_expr='A*(1-(N+1)/{F+1})+B*(N+1)/{F+1}'[x];[m][x]concat=n=2,format=yuv420p[o]"
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','24','-i',T+'%04d.png','-filter_complex',vf,'-map','[o]','-c:v','libx264','-preset','slow','-tune','film','-profile:v','high','-crf',str(crf),'-maxrate',mx,'-bufsize','8M','-movflags','+faststart','-an',sal+'.mp4'],check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',sal+'.mp4','-frames:v','1','-q:v','4',sal+'.jpg'],check=True);print(sal,os.path.getsize(sal+'.mp4')/1e6,os.path.getsize(sal+'.jpg')/1e3)
