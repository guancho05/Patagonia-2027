# fin.py pc|cel : color, empalme corto del final con el principio y video
import sys,subprocess,os
k=sys.argv[1];T,sal,crf,mx=dict(pc=('kp/','intro',27,'3900k'),cel=('kc/','intro-v',25,'3000k'))[k];N=312;F=10;c=open('color.txt').read().strip()
vf=f"[0]hqdn3d=0:0:2.2:2.2,{c},split[a][b];[a]trim=start_frame={F}:end_frame={N-F},setpts=PTS-STARTPTS[m];[b]split[c][d];[c]trim=start_frame={N-F}:end_frame={N},setpts=PTS-STARTPTS[t];[d]trim=start_frame=0:end_frame={F},setpts=PTS-STARTPTS[p];[t][p]blend=all_expr='A*(1-(N+1)/{F+1})+B*(N+1)/{F+1}'[x];[m][x]concat=n=2,format=yuv420p[o]"
subprocess.run(['ffmpeg','-v','error','-y','-framerate','24','-i',T+'%04d.png','-filter_complex',vf,'-map','[o]','-c:v','libx264','-preset','slow','-tune','film','-profile:v','high','-x264-params','aq-mode=3:aq-strength=1.0:deblock=0,0','-crf',str(crf),'-maxrate',mx,'-bufsize','8M','-movflags','+faststart','-an',sal+'.mp4'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',sal+'.mp4','-frames:v','1','-q:v','4',sal+'.jpg'],check=True);print(sal,os.path.getsize(sal+'.mp4')/1e6,'MB',os.path.getsize(sal+'.jpg')/1e3,'KB')
