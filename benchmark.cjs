const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
try{
const p=await browser.newPage()
p.on('pageerror',e=>console.log('ERROR',e))
await p.goto('http://127.0.0.1:3017/assets/index.html')
const files=fs.readdirSync(process.env.PHOTOS||'/tmp/jptest').filter(f=>f.endsWith('.jpg'))
let bad=[]
for(const f of files){
 const parts=f.split('_')
 const key=parts.length===3?parts[0]+parts[1]:'z'+(1+'east south west north haku hatsu chun'.split(' ').indexOf(parts[0]))
 const guess=await p.evaluate(async url=>{
 const img=await loadPhoto(url)
 return classify(img)[0][0]
 },'data:image/jpeg;base64,'+fs.readFileSync((process.env.PHOTOS||'/tmp/jptest')+'/'+f).toString('base64'))
 if(guess!==key)bad.push([key,guess])
}
console.log(files.length-bad.length,files.length,JSON.stringify(bad))
}finally{await browser.close()}
})()
