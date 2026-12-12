const norm=p=>p.replace('0','5')
function score({hand,groups=[],win=hand.length-1,three=false,seat=1,round=0,ron=false,reach=0,ippatsu=false,north=0,bonus=0,honba=0,loss=true,last=false,kan=false}){
 const fail=error=>({error})
 const tiles=hand.concat(groups.flatMap(g=>g.tiles))
 if(three&&tiles.some(p=>/^m[02-8]/.test(p)))return fail('三麻では二萬〜八萬は使えません')
 const counts={z4:north}
 for(let p of tiles.map(norm)){
  counts[p]=(counts[p]||0)+1
  if(counts[p]>4)return fail('同じ牌が5枚以上あります。抜き北も確認してください')
 }
 if(hand.length+groups.length*3!==14||!hand[win])return fail('手牌の枚数を確認してください')
 const rest=hand.filter((_,i)=>i!==win)
 if(!ron)rest.push(hand[win])
 const sh=M.Shoupai.fromString([rest.join(''),...groups.map(g=>g.code)].join(','))
 const param=M.Util.hule_param({rule:M.rule({'役満パオあり':false}),menfeng:seat,zhuangfeng:round,lizhi:reach,yifa:ippatsu,haidi:last?(ron?2:1):0,qianggang:kan&&ron,lingshang:kan&&!ron})
 param.extra=[{name:'ドラ・裏ドラ',fanshu:bonus},{name:'抜き北',fanshu:north}].filter(x=>x.fanshu)
 const r=M.Util.hule(sh,ron?hand[win]+'+':null,param)
 if(!r)return fail('アガリ形ではありません。牌を確認してください')
 if(!r.defen)return fail('役がありません。和了条件を確認してください')
 const f=r.fanshu,y=r.damanguan
 const base=y?8000*y:f>=13?8000:f>=11?6000:f>=8?4000:f>=6?3000:Math.min(2000,r.fu*2**(f+2))
 const limit=y?(y>1?y+'倍':'')+'役満':({8000:'数え役満',6000:'三倍満',4000:'倍満',3000:'跳満',2000:'満貫'})[base]||''
 const pay=k=>Math.ceil(base*k/100)*100+100*honba
 const add=three&&!loss?(seat?0.5:1):0
 const child=pay((seat?1:2)+add),parent=pay(2+add),n=three?2:3
 const total=ron?r.defen+300*honba:seat?parent+(n-1)*child:n*child
 const fmt=x=>x.toLocaleString('ja-JP')
 return {total,limit,detail:y?'':r.fu+'符 '+f+'翻',roles:r.hupai.map(h=>h.name+(typeof h.fanshu==='number'?' '+h.fanshu+'翻':'')),payment:ron?'ロン払い '+fmt(total)+'点':seat?'親 '+fmt(parent)+'点　子 '+fmt(child)+'点'+(three?'':'ずつ'):fmt(child)+'点 オール'}
}
