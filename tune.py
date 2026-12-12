exec(open('train.py').read().split('for i in range(1601):')[0])
for w,v in zip(net.parameters(),json.loads(Path('assets/model.js').read_text()[16:-2])):
 a=np.frombuffer(base64.b64decode(v),dtype='<f')
 if w.ndim==4:a=a.reshape(w.shape[0],3,3,w.shape[1]).transpose(0,3,1,2)
 w.data.copy_(torch.tensor(a.reshape(w.shape)))
for num,rows in enumerate([[],[],['.X.','.X.'],['X..','.R.','..X'],['X.X','X.X'],['X.X','.R.','X.X'],['X.X','R.R','R.R'],['X..','.X.','..X','R.R','R.R'],['X.X']*4,['XXX','RRR','XXX'],['R.R','.R.','R.R']]):
 if not rows:continue
 for j in range(20):
  im=np.ones((128,96,2),np.float32)*0
  radius=int(rng.integers(12,16))
  for r,row in enumerate(rows):
   for c,p in enumerate(row):
    if p=='.':continue
    u=48+(c-1)*(radius+2 if num in [2,4,5,6,8,10] or r>=3 else 30)
    v=int(np.linspace(19,109,len(rows))[r])
    if num==7 and r<3:v=18+r*14
    if num==7 and r>=3:v=77+(r-3)*30
    if num in [2,4]:v=32+r*64
    ink=(.85,0) if p=='X' else (.55,.46)
    for k in range(radius,0,-5):cv2.circle(im,(u,v),k,ink,int(rng.integers(2,5)))
  data[keys.index('p'+str(num%10))].append(cv2.resize(im,(24,32),interpolation=cv2.INTER_AREA).transpose(2,0,1))
opt.param_groups[0]['lr']=.00055
exec('for i in range(401):'+open('train.py').read().split('for i in range(1601):')[1].replace('rand(.55,1.6)','rand(.38,1.55)').replace('rand(.35,1.7)','rand(.16,1.4)').replace("Path('assets/model.js')","Path('assets/model.js')"))
