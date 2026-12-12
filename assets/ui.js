const $=id=>document.getElementById(id)
const blank=three=>({three,hand:[],groups:[],win:-1,seat:1,round:0,reach:0,ron:0,bonus:0,north:0,loss:1,honba:0,ippatsu:0,last:0,kan:0})
let s=blank(0),pos,adding,selected=[],scanned=false
const suits=['m','p','s','z'],all=suits.flatMap(x=>Array.from(x==='z'?'1234567':'123456789',n=>x+n)).concat(['m0','p0','s0'])
function pic(p){
 const name=p[0]==='z'?' 東南西北白發中'[p[1]]:(p[1]==='0'?'赤5':p[1])+'萬筒索'[suits.indexOf(p[0])]
 return '<img alt="'+name+'" src="t/'+p+'.png">'
}
$('fan').innerHTML=['s1','p5','z7'].map(pic).join('')
function seg(k,labels,disabled=false){
 return '<div class="seg">'+labels.map((l,i)=>'<button '+(disabled?'disabled':'')+' class="'+(s[k]===i?'on':'')+'" onclick="set(\''+k+'\','+i+')">'+l+'</button>').join('')+'</div>'
}
function set(k,v){
 if(k==='three'&&s.three!==v){
 if((s.hand.length||s.groups.length)&&!confirm('手牌と条件をリセットして切り替えますか？'))return
 s=blank(v);scanned=false
 }else s[k]=v
 render()
}
const capacity=()=>14-s.groups.length*3
function render(){
 const open=s.groups.some(g=>g.type!=='暗カン')
 if(open)s.reach=0
 if(!s.reach)s.ippatsu=0
 if(s.last)s.kan=0
 if(s.kan)s.ippatsu=0
 $('mode').innerHTML=seg('three',['四麻','三麻'])
 let cap=capacity(),done=s.hand.length===cap
 $('tiles').innerHTML='<h2><span>手牌　<small>'+s.hand.length+' / '+cap+' 枚</small></span><button class="link" onclick="resetHand()">'+(s.hand.length||s.groups.length?'リセット':'サンプルを試す')+'</button></h2>'+
 s.groups.map((g,i)=>'<div class="line"><div class="mini">'+g.tiles.map(pic).join('')+' '+g.type+'</div><button class="link" onclick="undoGroup('+i+')">戻す</button></div>').join('')+
 '<div class="rack">'+Array.from({length:cap},(_,i)=>'<button class="'+(s.win===i?'win ':'')+(scanned&&scanResults[i]?.weak?'weak':'')+'" onclick="editor('+Math.min(i,s.hand.length)+')">'+(scanned&&scanResults[i]?'<img class="crop" src="'+scanResults[i].photo+'">':'')+(s.hand[i]?pic(s.hand[i]):'<span class="slot">＋</span>')+'</button>').join('')+'</div>'+
 '<div class="hint">'+(scanned?'上が写真、下が候補です。？は特に要確認。<br><button class="link" onclick="$(&quot;scan&quot;).showModal();draw()">枚数・枠を直して再読込</button><br>':'')+(done?'金枠はアガリ牌です。タップで変更できます。':'＋で牌を追加、入力した牌をタップで修正')+'</div>'+
 '<div class="row">'+(!done?'<button class="primary" onclick="editor(s.hand.length)">手入力する</button>':'')+
 (s.groups.length<4?'<button style="white-space:nowrap;flex:1" onclick="groupEditor()">鳴き・カン</button>':'')+'</div>'
 let r=done?score(s):null
 $('result').innerHTML=!r?'':r.error?'<b>'+r.error+'</b>':'<div class="row"><b>'+(s.seat?'子':'親')+'の'+(s.ron?'ロン':'ツモ')+'</b><b>'+r.detail+'　'+r.limit+'</b></div><div class="points">'+r.total.toLocaleString('ja-JP')+' <small>点</small></div>'+r.payment+'<div class="tags">'+r.roles.map(x=>'<span>'+x+'</span>').join('')+'</div>'
 const line=(l,v)=>'<div class="line">'+l+v+'</div>'
 const count=(k,n)=>'<select onchange="set(\''+k+'\',+this.value)">'+Array.from({length:n+1},(_,i)=>'<option '+(i===s[k]?'selected':'')+'>'+i+'</option>').join('')+'</select>'
 $('options').innerHTML='<h2>和了条件</h2>'+line('アガリ方',seg('ron',['ツモ','ロン']))+line('自風',seg('seat',Array.from(s.three?'東南西':'東南西北')))+line('場風',seg('round',Array.from('東南西北')))+
 (s.three?line('抜き北',count('north',4))+line('ツモ損',seg('loss',['なし','あり'])):'')+
 line('リーチ',seg('reach',['なし','あり','ダブル'],open))+(s.reach?line('一発',seg('ippatsu',['なし','あり'],s.kan)):'')+
 line('ドラ・裏ドラ 合計',count('bonus',40))+'<div class="hint">赤ドラ'+(s.three?'と抜き北':'')+'は自動加算します。</div>'+line('本場',count('honba',30))+line(s.ron?'河底撈魚':'海底摸月',seg('last',['なし','あり']))+line(s.ron?'槍槓':'嶺上開花',seg('kan',['なし','あり'],s.last))
}
function resetHand(){
 if(!s.hand.length&&!s.groups.length){s.hand='p2 p3 p4 p3 p4 p5 s2 s3 s4 s6 s6 p5 p6 p7'.split(' ');s.win=13}
 else if(confirm('手牌と和了条件をリセットしますか？')){s=blank(s.three);scanned=false}
 render()
}
function palette(fn){
 return '<div class="grid">'+all.map(p=>'<button '+(s.three&&/^m[02-8]/.test(p)?'disabled':'')+' onclick="'+fn+'(\''+p+'\')">'+pic(p)+'</button>').join('')+'</div>'
}
function modal(title,html){
 $('edit').innerHTML='<h2>'+title+'<button class="link" onclick="$(\'edit\').close()">閉じる</button></h2>'+html
 if(!$('edit').open)$('edit').showModal()
}
function editor(i){
 pos=i;adding=i===s.hand.length
 modal(adding?'牌を追加　'+i+' / '+capacity():'牌を変更',adding?'<div class="rack">'+s.hand.map(pic).join('')+'</div>':'<div class="mini">'+pic(s.hand[i])+'<button onclick="finish('+i+')">アガリ牌にする</button><button onclick="removeTile()">削除</button></div>')
 $('edit').insertAdjacentHTML('beforeend',scanHint(i)+palette('choose')+(adding&&i?'<button onclick="s.hand.pop();s.win=s.hand.length-1;render();editor(s.hand.length)">1枚戻す</button>':''))
}
function finish(i){s.win=i;$('edit').close();render()}
function removeTile(){if(scanned)scanResults.splice(pos,1);s.hand.splice(pos,1);finish(pos===s.win?s.hand.length-1:s.win-(pos<s.win))}
function choose(p){
 if(scanned&&scanResults[pos])scanResults[pos].weak=false
 s.hand[pos]=p
 if(adding&&s.hand.length<capacity()){s.win=pos;render();editor(pos+1)}
 else finish(adding?pos:s.win)
}
function groupEditor(){
 selected=[]
 modal('鳴き・カンを登録','<div class="hint">手牌から3枚選択、または下の一覧から新規入力。カンは同じ牌を3枚選び、4枚目を自動追加します。</div><div id="chosen"></div>'+palette('addGroupTile')+'<div class="wrap">'+(s.three?'':'<button onclick="meld(0)">チー</button>')+'<button onclick="meld(1)">ポン</button><button onclick="meld(2)">明カン</button><button onclick="meld(3)">暗カン</button><button onclick="groupEditor()">選び直す</button></div><div class="hint" id="warn"></div>')
 chosen()
}
function chosen(){
 $('chosen').innerHTML='<div class="rack">'+s.hand.map((p,i)=>'<button class="'+(selected.some(x=>x.i===i)?'win':'')+'" onclick="addGroupTile(\''+p+'\','+i+')">'+pic(p)+'</button>').join('')+'</div><div class="mini">選択中 '+selected.map(x=>pic(x.p)).join('')+'</div>'
}
function addGroupTile(p,i=-1){
 if(i>=0&&selected.some(x=>x.i===i))selected=selected.filter(x=>x.i!==i)
 else if(selected.length<3)selected.push({p,i})
 chosen()
}
function meld(t){
 let a=selected.map(x=>x.p).sort((a,b)=>norm(a).localeCompare(norm(b))),left=s.hand.filter((_,i)=>!selected.some(x=>x.i===i))
 const warn=m=>$('warn').textContent=m
 if(left.length>capacity()-3)return warn('手牌の中から選んでください')
 if(a.length!==3||a.some((p,i)=>p[0]!==a[0][0]||+norm(p)[1]!==+norm(a[0])[1]+(t?0:i))||(!t&&a[0][0]==='z'))return warn('組み合わせを確認してください')
 if(t>1)a.push(norm(a[0]))
 const code=M.Shoupai.valid_mianzi(a[0][0]+a.map(x=>x[1]).join('')+(t===3?'':'-'))
 if(!code)return warn('登録できません')
 s.groups.push({tiles:a,code,type:['チー','ポン','明カン','暗カン'][t]})
 const w=selected.some(x=>x.i===s.win)?left.length-1:s.win-selected.filter(x=>x.i>=0&&x.i<s.win).length
 if(scanned)scanResults=scanResults.filter((_,i)=>!selected.some(x=>x.i===i))
 s.hand=left;scanned=false;finish(w)
}
function undoGroup(i){
 const g=s.groups.splice(i,1)[0]
 s.hand.push(...g.tiles.slice(0,3))
 if(s.win<0)s.win=s.hand.length-1
 render()
}
render()
