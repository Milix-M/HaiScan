const canvas=$('photo'),ctx=canvas.getContext('2d'),zoom=$('zoom')
let source,box,drag=-1
function pick(camera){
 const el=$(camera?'camera':'file')
 el.value='';el.click()
}
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
function loadPhoto(url){
 return new Promise((resolve,reject)=>{
 const im=new Image()
 im.onload=()=>resolve(im);im.onerror=reject;im.src=url
 })
}
for(const el of [$('file'),$('camera')])el.onchange=async()=>{
 if(!el.files.length)return
 const url=URL.createObjectURL(el.files[0])
 try{await prepare(await loadPhoto(url))}catch(e){alert('画像を開けませんでした。別の写真をお試しください。')}finally{URL.revokeObjectURL(url)}
}
function prepare(im){
 const scale=Math.min(1,1800/Math.max(im.width,im.height))
 source=surface(Math.round(im.width*scale),Math.round(im.height*scale))
 source.getContext('2d').drawImage(im,0,0,source.width,source.height)
 $('number').innerHTML=Array.from({length:capacity()},(_,i)=>'<option value="'+(capacity()-i)+'">'+(capacity()-i)+' 枚</option>').join('')
 $('gap').checked=true
 if(verticalRow())rotatePhoto(-1)
 else detectFrame()
 if(upsideDown())rotatePhoto(2)
 $('scan').showModal()
}
function pale(r,g,b){
 return Math.min(r,g,b)>115&&Math.max(r,g,b)-Math.min(r,g,b)<65
}
// Compare how concentrated the pale pixels are along each axis. A portrait
// photo can still contain a horizontal hand, and vice versa.
function verticalRow(){
 const scale=320/Math.max(source.width,source.height)
 const w=Math.max(1,Math.round(source.width*scale)),h=Math.max(1,Math.round(source.height*scale))
 const g=surface(w,h).getContext('2d')
 g.drawImage(source,0,0,w,h)
 const d=g.getImageData(0,0,w,h).data,rows=new Uint16Array(h),cols=new Uint16Array(w)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x)
  if(pale(d[i],d[i+1],d[i+2])){rows[y]++;cols[x]++}
 }
 const strength=counts=>counts.reduce((sum,n)=>sum+n*n,0)
 return strength(cols)>strength(rows)*1.15
}
function rotatePhoto(turns){
 const {width:w,height:h}=source
 const next=turns%2?surface(h,w):surface(w,h)
 const g=next.getContext('2d')
 g.translate(next.width/2,next.height/2)
 g.rotate(turns*Math.PI/2)
 g.drawImage(source,-w/2,-h/2)
 source=next
 // A half-turn keeps the same row axis. Carry any manual edits with it.
 const edited=turns===2&&(bend||box.some(([x,y],i)=>x!==initialBox[i][0]||y!==initialBox[i][1]))
 const previous=box,curve=Number($('curve').value)
 detectFrame()
 if(edited){
  box=[2,3,0,1].map(i=>[canvas.width-previous[i][0],canvas.height-previous[i][1]])
  $('curve').value=-curve
  draw()
 }
}
function detectFrame(){
 canvas.width=840;canvas.height=Math.round(760*source.height/source.width)+80
 ctx.drawImage(source,40,40,760,canvas.height-80)
 const data=ctx.getImageData(0,0,840,canvas.height).data
 const bright=(x,y)=>{
 const i=4*(y*840+x),r=data[i],g=data[i+1],b=data[i+2]
 return +pale(r,g,b)
 }
 // Locate the strongest continuous band of pale tile faces.
 function span(n,fn){
 let best=0,sum=0,a=0,start=0,end=n-1
 for(let i=0;i<n;i++){
 sum+=fn(i)
 if(sum>best){best=sum;start=a;end=i}
 if(sum<0){sum=0;a=i+1}
 }
 return [start,end]
 }
 const h=canvas.height
 let [top,bottom]=span(h,y=>{let n=0;for(let x=40;x<800;x+=3)n+=bright(x,y);return n-69})
 let [l,r]=span(840,x=>{let n=0;for(let y=top;y<=bottom;y++)n+=bright(x,y);return n-(bottom-top+1)*.32})
 const foundBand=r-l>=100&&bottom-top>=18&&bottom-top<=(r-l)*2/capacity()
 if(!foundBand){
 l=61;r=779;top=h/2-475/capacity();bottom=h-top
 }
 box=[[l,top],[r+1,top],[r+1,bottom+1],[l,bottom+1]]
 initialBox=detectCorners(bright,h)||box
 // A separate group may fall outside the largest connected component.
 const spanWidth=initialBox[1][0]+initialBox[2][0]-initialBox[0][0]-initialBox[3][0]
 if(foundBand&&r-l>spanWidth*.55&&r-l>300&&bottom-top<(r-l)*.25)initialBox=box
 // Standing tiles expose a bright strip above the printed faces.
 // Trim it only when a broad, sharp shadow edge spans most of the row.
 if(foundBand&&initialBox===box&&bottom-top>30&&r-l>300){
  let best=0,cut=0
  for(let y=top+4;y<top+(bottom-top)*.31;y++){
   let drops=0
   for(let x=l;x<r;x+=3){
    const i=(y*840+x)*4
    if(data[i-6720+1]>178&&data[i-6720+1]-data[i+6720+1]>32)drops++
   }
   if(drops>best){best=drops;cut=y}
  }
  if(best>(r-l)*.14)box[0][1]=box[1][1]=cut
  else {
   for(let y=top+1;y<top+(bottom-top)*.34;y++){
    let ink=0
    for(let x=l;x<r;x+=2)if(data[4*(840*y+x)+1]<170)ink++
    if(ink>(r-l)*.055){
     if(y-top>(bottom-top)*.18)box[0][1]=box[1][1]=y-Math.round((bottom-top)*.055)
     break
    }
   }
  }
 }
 pixels=source.getContext('2d').getImageData(0,0,source.width,source.height).data
 resetFrame()
}
let initialBox,pixels,warp,bend=0
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function valid(q){
 return q.every((p,i)=>cross(p,q[(i+1)%4],q[(i+2)%4])>150)
}
// Join nearby pale regions across tile seams. Trace the outer hull of the largest cluster.
function detectCorners(bright,h){
 const mask=new Uint8Array(840*h),stack=new Int32Array(mask.length)
 for(let y=40;y<h-40;y+=2)for(let x=40;x<800;x+=2)mask[y*840+x]=bright(x,y)
 let best=0,points=[]
 for(let i=0;i<mask.length;i+=2){
  if(!mask[i])continue
  let end=1
  stack[0]=i;mask[i]=0
  for(let j=0;j<end;j++){
   const k=stack[j]
   for(let d of [-2,2,-1680,1680,-4,4,-3360,3360,-6,6,-5040,5040]){
    if(mask[k+d]){mask[k+d]=0;stack[end++]=k+d}
   }
  }
  if(end<=best||end<350)continue
  best=end
  const lo=new Int32Array(840).fill(h),hi=new Int32Array(840)
  for(let j=0;j<end;j++){
   const x=stack[j]%840,y=Math.floor(stack[j]/840)
   lo[x]=Math.min(lo[x],y);hi[x]=Math.max(hi[x],y)
  }
  points=[]
  for(let x=40;x<800;x+=2)if(hi[x])points.push([x,lo[x]],[x,hi[x]+2])
 }
 function chain(ps){
  const a=[]
  for(const p of ps){
   while(a.length>1&&cross(a[a.length-2],a[a.length-1],p)<=0)a.pop()
   a.push(p)
  }
  return a.slice(0,-1)
 }
 const edges=points.slice()
 const q=chain(points).concat(chain(points.reverse()))
 while(q.length>4){
  const n=q.length,areas=q.map((p,i)=>cross(q[(i+n-1)%n],p,q[(i+1)%n]))
  q.splice(areas.indexOf(Math.min(...areas)),1)
 }
 if(q.length!==4)return null
 q.sort((a,b)=>a[0]-b[0])
 const [a,d]=q.slice(0,2).sort((a,b)=>a[1]-b[1]),[b,c]=q.slice(2).sort((a,b)=>a[1]-b[1])
 const ratio=(b[0]+c[0]-a[0]-d[0])/(d[1]+c[1]-a[1]-b[1])
 // Seen from the side, each tile can be much narrower than its height.
 if(!valid([a,b,c,d])||ratio<capacity()*.22||ratio>capacity()*2)return null
 // Recover edge intersections even when rounded corners shift hull vertices.
 const left=edges[0][0],right=edges[edges.length-1][0]+2
 if(Math.abs(a[0]-d[0])<25&&Math.abs(b[0]-c[0])<25&&right-left>200){
  const refined=[a,b,c,d].map(p=>p.slice())
  for(let side=0;side<2;side++){
   const ends=[[],[]]
   for(let i=side;i<edges.length;i+=2){
    const [x,y]=edges[i],u=(x+1-left)/(right-left)
    if(u<.06||u>.94)ends[+(u>.5)].push([x+1,y])
   }
   if(ends.some(e=>e.length<4))return [a,b,c,d]
   const median=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)]
   const [p,r]=ends.map(e=>[median(e.map(v=>v[0])),median(e.map(v=>v[1]))])
   const slope=(r[1]-p[1])/(r[0]-p[0])
   const intercept=median(ends.flat().map(([x,y])=>y-slope*x))
   refined[side?3:0]=[left,intercept+slope*left]
   refined[side?2:1]=[right,intercept+slope*right]
  }
  if(valid(refined))return refined
 }
 return [a,b,c,d]
}
function resetFrame(){
 box=initialBox.map(p=>p.slice());drag=-1
 $('curve').value=0;draw()
}
// Unit square to quadrilateral homography. The denominator accounts for depth.
function transform(){
 const [[x,y],[r,t],[s,b],[l,d]]=box
 const dx=r-s,dy=t-b,ex=l-s,ey=d-b
 const ax=x-r+s-l,ay=y-t+b-d,det=dx*ey-ex*dy
 const g=(ax*ey-ex*ay)/det,h=(dx*ay-ax*dy)/det
 return [x,(1+g)*r-x,(1+h)*l-x,y,(1+g)*t-y,(1+h)*d-y,g,h]
}
function point(u,v){
 const m=warp,w=1+m[6]*u+m[7]*v
 return [(m[0]+m[1]*u+m[2]*v)/w,(m[3]+m[4]*u+m[5]*v)/w+bend*4*u*(1-u)]
}
function draw(){
 warp=transform()
 bend=Number($('curve').value)*(box[2][1]+box[3][1]-box[0][1]-box[1][1])/200
 $('amount').textContent=$('curve').value+'%'
 ctx.fillStyle='#142e29';ctx.fillRect(0,0,840,canvas.height)
 ctx.drawImage(source,40,40,760,canvas.height-80)
 function outline(){
  ctx.moveTo(...box[0])
  for(let i=1;i<=48;i++)ctx.lineTo(...point(i/48,0))
  for(let i=48;i>=0;i--)ctx.lineTo(...point(i/48,1))
  ctx.closePath()
 }
 ctx.fillStyle='#001b1988';ctx.beginPath();ctx.rect(0,0,840,canvas.height)
 outline();ctx.fill('evenodd')
 const n=Number($('number').value)
 ranges=layout(n)
 ctx.beginPath();outline()
 for(const x of new Set(ranges.flat())){ctx.moveTo(...point(x,0));ctx.lineTo(...point(x,1))}
 ctx.strokeStyle='#36ffd3';ctx.lineWidth=2;ctx.stroke()
 for(const p of box){ctx.beginPath();ctx.arc(...p,14,0,7);ctx.fillStyle='white';ctx.fill();ctx.stroke()}
 zoom.width=n*54;zoom.height=72;zoom.style.maxWidth=n*54+'px'
 rectify()
}
function coords(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*840/r.width,(e.clientY-r.top)*canvas.height/r.height]}
canvas.onpointerdown=e=>{
 const [x,y]=coords(e),d=box.map(p=>Math.hypot(p[0]-x,p[1]-y))
 drag=d.indexOf(Math.min(...d));canvas.setPointerCapture(e.pointerId)
}
canvas.onpointerup=canvas.onpointercancel=()=>drag=-1
canvas.onpointermove=e=>{
 if(drag<0)return
 const [x,y]=coords(e),a=box[drag^1],b=box[3-drag]
 const old=box[drag]
 box[drag]=[Math.max(40,Math.min(800,drag===0||drag===3?Math.min(x,a[0]-30):Math.max(x,a[0]+30))),Math.max(40,Math.min(canvas.height-40,drag<2?Math.min(y,b[1]-12):Math.max(y,b[1]+12)))]
 if(!valid(box)){box[drag]=old;return}
 draw()
}
// Bilinear resampling. Recognition reads this same corrected preview.
function rectify(){
 const w=zoom.width,sw=source.width,sh=source.height
 const z=zoom.getContext('2d'),out=z.createImageData(w,72)
 for(let y=0;y<72;y++)for(let x=0;x<w;x++){
  const [l,r]=ranges[Math.floor(x/54)]
  const [u,v]=point(l+(r-l)*(x%54+.5)/54,(y+.5)/72)
  const px=Math.min(sw-1,Math.max(0,(u-40)*sw/760-.5))
  const py=Math.min(sh-1,Math.max(0,(v-40)*sh/(canvas.height-80)-.5))
  const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy
  const i=4*(iy*sw+ix),j=4*(y*w+x),right=ix<sw-1?4:0,down=iy<sh-1?4*sw:0
  for(let k=i;k<i+3;k++){
   out.data[j+k-i]=(1-fy)*((1-fx)*pixels[k]+fx*pixels[k+right])+fy*((1-fx)*pixels[k+down]+fx*pixels[k+down+right])
  }
  out.data[j+3]=255
 }
 z.putImageData(out,0,0)
}
// Conv3x3, ReLU, 2x2 max pooling. Model weights use OHWI order.
const weights=modelData.map(v=>new Float32Array(Uint8Array.from(atob(v),c=>c.charCodeAt(0)).buffer))
function layer(x,w,h,c,k){
 const a=weights[k],bias=weights[k+1],n=bias.length
 const out=new Float32Array(w*h*n/4),buf=new Float32Array(9*c)
 for(let y=0;y<h;y++)for(let u=0;u<w;u++){
  let j=0
  for(let r=y-1;r<=y+1;r++){
   const start=(r*w+u-1)*c
   for(let col=u-1;col<=u+1;col++){
    const offset=start+(col-u+1)*c
    if(r<0||r>=h||col<0||col>=w){buf.fill(0,j,j+c);j+=c}
    else for(let i=0;i<c;i++)buf[j++]=x[offset+i]
   }
  }
  const p=((y>>1)*(w>>1)+(u>>1))*n
  let idx=0
  for(let i=0;i<n;i++){
   let sum=bias[i]
   for(let b=0;b<buf.length;b++)sum+=a[idx++]*buf[b]
   if(sum>out[p+i])out[p+i]=sum
  }
 }
 return out
}
function dense(x,k){
 const a=weights[k],bias=weights[k+1]
 let j=0
 return bias.map(v=>{
  for(let i=0;i<x.length;i++)v+=a[j++]*x[i]
  return k===6?Math.max(0,v):v
 })
}
function classify(im){
 const logits=new Float32Array(all.length)
 for(const scale of [1,.9,1.03]){
  const values=infer(im,scale)
  for(let i=0;i<values.length;i++)logits[i]+=values[i]/3
 }
 return all.map((p,i)=>[p,logits[i]]).filter(([p])=>!s.three||!/^m[02-8]/.test(p)).sort((a,b)=>b[1]-a[1])
}
function infer(im,scale){
 const c=surface(24,32),g=c.getContext('2d')
 g.imageSmoothingQuality='high'
 g.fillStyle="white";g.fillRect(0,0,24,32)
 g.drawImage(im,12*(1-scale),16*(1-scale),24*scale,32*scale)
 const d=g.getImageData(0,0,24,32).data
 const bg=[0,1,2].map(k=>{
  const v=[]
  for(let i=k;i<d.length;i+=4)v.push(d[i])
  return Math.max(80,v.sort((a,b)=>a-b)[652])
 })
 const x=new Float32Array(24*32*2)
 for(let y=2;y<30;y++)for(let u=2;u<22;u++){
  const j=(y*24+u)*4,r=d[j]/bg[0],green=d[j+1]/bg[1],b=d[j+2]/bg[2]
  x[j/2]=Math.max(0,.95-(r+green+b)/3)
  x[j/2+1]=Math.max(0,r-green-.04)
 }
 const a=layer(x,24,32,2,0),b=layer(a,12,16,16,2),t=layer(b,6,8,32,4)
 const flat=new Float32Array(576)
 for(let i=0;i<t.length;i++)flat[(i%48)*12+Math.floor(i/48)]=t[i]
 return dense(dense(flat,6),8)

}
// Detect a vertical strip of felt or dark background in the rectified row.
// Divide each side independently so a detached pair does not shift the other tiles.
let ranges=[],scanResults=[]
function layout(n){
 const width=640,flags=[]
 for(let x=0;x<width;x++){
  let blank=0
  for(let y=0;y<15;y++){
   const [u,v]=point((x+.5)/width,.16+.68*y/14)
   const i=4*(Math.floor((v-40)*source.height/(canvas.height-80))*source.width+Math.floor((u-40)*source.width/760))
   const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
   if(Math.max(r,g,b)<85||g>r*1.45&&g>90||b>r*1.65&&b>100)blank++
  }
  flags.push(blank>=13)
 }
 let strips=[]
 for(let x=0;x<width;x++){
  if(!flags[x])continue
  let a=x
  while(x<width&&flags[x])x++
  if(x-a>=5&&a>16&&x<width-16)strips.push([a/width,x/width])
 }
 const parts=(l,r,k)=>Array.from({length:k},(_,i)=>[l+(r-l)*i/k,l+(r-l)*(i+1)/k])
 let result=parts(0,1,n),groups=[n]
 if($('gap').checked&&strips.length&&strips.length<n){
  const spans=[0,...strips.map(g=>g[1])].map((l,i)=>[l,strips[i]?.[0]??1])
  const total=spans.reduce((sum,[l,r])=>sum+r-l,0)
  const counts=spans.map(([l,r])=>(r-l)*n/total)
  const rounded=counts.map(Math.round)
  if(rounded.reduce((a,b)=>a+b,0)===n&&counts.every((v,i)=>rounded[i]&&Math.abs(v-rounded[i])<.43)){
   groups=rounded
   result=spans.flatMap(([l,r],i)=>parts(l,r,rounded[i]))
  }
 }
 $('split').textContent=groups.length>1?groups.join(' ＋ ')+' 枚':''
 return result
}
function cropTile(i){
 const tile=surface(54,72)
 tile.getContext('2d').drawImage(zoom,i*54,0,54,72,0,0,54,72)
 return tile
}
// Compare both readings of the same face at a single scale. Vote once for
// the whole hand so that tile order and the winning tile rotate together.
function upsideDown(){
 const flipped=surface(54,72),g=flipped.getContext('2d')
 g.setTransform(-1,0,0,-1,54,72)
 let vote=0
 for(let i=0;i<ranges.length;i++){
  const tile=cropTile(i)
  g.drawImage(tile,0,0)
  const a=infer(tile,1),b=infer(flipped,1)
  const up=Math.max(...a),down=Math.max(...b)
  if(a.indexOf(up)===b.indexOf(down)&&Math.abs(up-down)<6)continue
  vote+=Math.max(-20,Math.min(20,down-up))
  if(Math.abs(vote)>=60)break
 }
 return vote>6
}
function recognize(){
 scanResults=ranges.map((_,i)=>{
  const tile=cropTile(i)
  const ranked=classify(tile)
  return {photo:tile.toDataURL('image/jpeg',.94),ranked,weak:ranked[0][1]-ranked[1][1]<4}
 })
 s.hand=scanResults.map(t=>t.ranked[0][0])
 scanned=true;s.win=s.hand.length===capacity()?s.hand.length-1:-1
 $('scan').close();render();$('tiles').scrollIntoView()
}
function scanHint(i){
 const t=scanned&&scanResults[i]
 if(!t)return ''
 return '<div class="mini" style="margin-top:12px"><img style="width:48px" src="'+t.photo+'">候補 '+t.ranked.slice(0,4).map(([p])=>'<button style="padding:5px" onclick="choose(\''+p+'\')">'+pic(p)+'</button>').join('')+'</div>'
}
