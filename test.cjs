const {chromium}=require('playwright'),assert=require('node:assert/strict'),sharp=require('sharp')
;(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await browser.newPage({viewport:{width:375,height:840}})
p.on('pageerror',e=>console.log('ERROR',e))
p.setDefaultTimeout(3500)
const hand='p2 p3 p4 p3 p4 p5 s2 s3 s4 s6 s6 p5 p6 p7'.split(' ')
const jpg=await sharp({create:{width:1640,height:900,channels:3,background:'#196051'}}).composite(hand.flatMap((x,i)=>[{input:{create:{width:108,height:144,channels:3,background:'#faf5eb'}},top:370,left:64+i*108},{input:'assets/t/'+x+'.png',top:370,left:64+i*108}])).jpeg({quality:75}).toBuffer()
for(const file of ['assets/index.html','HaiScan.html']){
await p.goto('http://127.0.0.1:3017/'+file)
for(const width of [320,375,412,591]){
 await p.setViewportSize({width,height:840})
 const btn=await p.locator("#mode button").last().boundingBox()
 assert(btn.y>=18 && btn.height>=48 && btn.x+btn.width<=width-8)
 await p.locator("#mode button").last().click()
 assert.equal(await p.evaluate(()=>s.three),1)
 await p.locator("#mode button").first().click()
}
await p.setViewportSize({width:375,height:840})
await p.screenshot({path:'/tmp/ui.png'})
const click=t=>p.getByText(t,{exact:true}).first().click()
await click('サンプルを試す')
console.log(await p.locator('#result').innerText())
await p.setInputFiles('#file',{name:'hand.jpg',mimeType:'image/jpeg',buffer:jpg})
await click('読み取る')
await p.waitForSelector('#scan',{state:'hidden'})
console.log(await p.evaluate(()=>[box,s.hand]))
assert.deepEqual(await p.evaluate(()=>s.hand),hand)
// Project a tile row at an angle, with the far end 30% smaller.
async function project(curve){
 const input=await sharp(jpg).removeAlpha().raw().toBuffer()
 const output=Buffer.alloc(1640*900*3)
 for(let x=0;x<1640;x++){
  const t=(x-85)/1470, u=t/(1.42-.42*t)
  for(let y=0;y<900;y++){
   const v=(y-264-180*t-curve*4*u*(1-u))/(160*(1-.42*t/1.42))
   const i=3*(x+1640*y)
   if(u<0||u>=1||v<0||v>=1){output[i]=25;output[i+1]=96;output[i+2]=81;continue}
   const j=3*(64+Math.floor(1512*u)+1640*(370+Math.floor(144*v)))
   for(let k=0;k<3;k++)output[i+k]=input[j+k]
  }
 }
 return sharp(output,{raw:{width:1640,height:900,channels:3}}).jpeg().toBuffer()
}
for(const curve of [0,34]){
 await p.setInputFiles('#file',{name:'oblique.jpg',mimeType:'image/jpeg',buffer:await project(curve)})
 await p.waitForSelector('#scan[open]')
 await p.locator('#curve').fill('25')
 await click('自動検出に戻す')
 assert.equal(await p.locator('#curve').inputValue(),'0')
 if(curve)await p.locator('#curve').fill('25')
 await p.screenshot({path:'/tmp/scan'+curve+'.png'})
 await click('読み取る')
 await p.waitForSelector('#scan',{state:'hidden'})
 console.log('skew',curve,await p.evaluate(()=>[box,s.hand]))
 assert.deepEqual(await p.evaluate(()=>s.hand),hand)
}
const results=await p.evaluate(()=>{
 const hand='m1 m2 m3 p1 p2 p3 s1 s2 s3 z1 z1 z1 z2 z2'.split(' ')
 const base={...s,bonus:2}
 return [score({hand}),score(base),score({...base,three:1}),score({...base,three:1,loss:0}),score({...base,three:1,seat:0}),score({...base,three:1,seat:0,loss:0}),score({...base,three:1,ron:1,reach:1}),score({...s,three:1,north:2}),score({...s,three:1,hand}),score({...s,three:1,north:4,hand:Array(14).fill('z4')})]
})
console.log(results.map(x=>x.total||x.error))
assert.equal(results[0].total,12000)
assert.deepEqual(results.slice(1,8).map(x=>x.total),[8000,6000,8000,8000,12000,8000,6000])
assert(results[8].error&&results[9].error)
const row='m9 s2 s3 s5 p3 p4 p6 p7 p9 z1 z4 z3 z3'.split(' ')
const folder=process.env.PHOTOS
const faces=await Promise.all(row.map(async(x,i)=>{
 const name=x[0]==='z'?['','east','south','west','north'][+x[1]]:x.split('').join('_')
 const path=folder?folder+'/'+name+'_3.jpg':'assets/t/'+x+'.png'
 return {input:await sharp(path).flatten({background:'#fffdf6'}).resize(78,90,{fit:'fill'}).png().toBuffer(),left:112+i*78+(i>=11?26:0),top:407}
}))
const separated=await sharp({create:{width:1280,height:960,channels:3,background:'#008155'}}).composite([...faces.map(({left,top})=>({left,top:top-22,input:{create:{width:78,height:22,channels:3,background:'#fffcf2'}}})),...faces]).jpeg().toBuffer()
await p.setInputFiles('#file',{name:'separate.jpg',mimeType:'image/jpeg',buffer:separated})
await p.waitForSelector('#scan[open]')
await p.selectOption('#number','13')
await p.screenshot({path:'/tmp/separate.png'})
assert.match(await p.locator('#split').innerText(),/11.*2/)
await click('読み取る')
console.log('row',await p.evaluate(()=>s.hand))
await p.screenshot({path:'/tmp/read.png'})
assert.deepEqual(await p.evaluate(()=>s.hand),row)
await p.locator('#tiles .rack button').first().click()
await p.locator('#edit .mini button:has(img)').first().click()
await p.evaluate(()=>$('edit').close())
await click('手入力する')
await p.locator('#edit .grid button').first().click()
assert.equal(await p.evaluate(()=>s.hand.length),14)
p.once('dialog',d=>d.accept())
await click('三麻')
await click('鳴き・カン')
await p.evaluate(()=>{groupEditor();for(let i=0;i<3;i++)addGroupTile('z7');meld(1)})
assert.equal(await p.evaluate(()=>capacity()),11)
}
}finally{await browser.close()}
})()
