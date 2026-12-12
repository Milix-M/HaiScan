import torch, cv2, numpy as np, csv, glob, random, json, base64
from torch import nn
from pathlib import Path
torch.set_num_threads(4)
torch.manual_seed(42)
rng=np.random.default_rng(42)
keys=[s+str(i) for s in 'mps' for i in range(1,10)]+['z'+str(i) for i in range(1,8)]+['m0','p0','s0']
order=[s+str(i) for s in 'psm' for i in range(1,10)]+list('z'+i for i in '1234765')
def load(path):
 im=cv2.imread(str(path),-1)
 if im.shape[2]==4:
  a=im[:,:,3:]/255.
  im=im[:,:,:3]*a+255*(1-a)
 im=cv2.resize(im.astype('float32'),(24,32),interpolation=cv2.INTER_AREA)
 b,g,r=(im/np.maximum(80,np.percentile(im,85,axis=(0,1)))).transpose(2,0,1)
 return np.stack([np.maximum(0,.95-(b+g+r)/3),np.maximum(0,r-g-.04)]).astype('float32')
data=[[load('assets/t/'+k+'.png')]*13 for k in keys]
root=Path('/tmp/mahjong-dataset-master')
for name,num,*_ in list(csv.reader(open(root/'tiles-data/data.csv')))[1:]:
 if int(num) in range(1,34):data[keys.index(order[int(num)-1])].append(load(root/'tiles-resized'/name))
def masked(x):
 x[:,:,:2]=0;x[:,:,-2:]=0;x[:,:,:,:2]=0;x[:,:,:,-2:]=0
 return x
test=[];labels=[]
for f in sorted(glob.glob('/tmp/jptest/*.jpg')):
 parts=Path(f).stem.split('_')
 key=''.join(parts[:2]) if len(parts)==3 else 'z'+str('east south west north haku hatsu chun'.split().index(parts[0])+1)
 test.append(load(f));labels.append(keys.index(key))
test=masked(torch.tensor(np.stack(test))) if test else None
net=nn.Sequential(nn.Conv2d(2,16,3,padding=1),nn.ReLU(),nn.MaxPool2d(2),nn.Conv2d(16,32,3,padding=1),nn.ReLU(),nn.MaxPool2d(2),nn.Conv2d(32,48,3,padding=1),nn.ReLU(),nn.MaxPool2d(2),nn.Flatten(),nn.Linear(576,96),nn.ReLU(),nn.Dropout(.2),nn.Linear(96,37)).to(memory_format=torch.channels_last)
opt=torch.optim.AdamW(net.parameters(),lr=.003)
N=128
def rand(a,b):return torch.rand(N)*(b-a)+a
for i in range(1601):
 y=rng.integers(37,size=N)
 x=torch.from_numpy(np.stack([data[k][rng.integers(len(data[k]))] for k in y]))
 mat=torch.stack([rand(.82,1.18),rand(-.14,.14),rand(-.14,.14),rand(-.08,.08),rand(.84,1.18),rand(-.12,.12)],1).view(N,2,3)
 x=nn.functional.grid_sample(x,nn.functional.affine_grid(mat,x.size(),align_corners=False),align_corners=False)
 x[:,0]*=rand(.55,1.6)[:,None,None]
 x[:,1]*=rand(.35,1.7)[:,None,None]
 x+=torch.randn_like(x)*.026
 x[:,0]+=rand(-.07,.10)[:,None,None]*torch.linspace(-1,1,32)[None,:,None]
 if i==1150:opt.param_groups[0]['lr']=.0007
 net.train()
 opt.zero_grad()
 loss=nn.functional.cross_entropy(net(masked(x.clamp(0,1)).contiguous(memory_format=torch.channels_last)),torch.tensor(y))
 loss.backward();opt.step()
 if i%200==0:
  net.eval()
  with torch.no_grad():pred=net(test).argmax(1).tolist() if test is not None else []
  print(i,round(loss.item(),3),sum(a==b for a,b in zip(labels,pred)),len(labels),[(keys[a],keys[b]) for a,b in zip(labels,pred) if a!=b][:10],flush=True)
  arrays=[]
  for p in net.parameters():
   a=p.detach().numpy()
   if a.ndim==4:a=a.transpose(0,2,3,1)
   arrays.append(base64.b64encode(a.astype('<f').tobytes()).decode())
  Path('assets/model.js').write_text('const modelData='+json.dumps(arrays)+';\n')
