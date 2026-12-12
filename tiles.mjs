import * as t from 'riichi-mahjong-tiles'
import {renderToStaticMarkup as render} from 'react-dom/server'
import React from 'react'
import sharp from 'sharp'
for(let [i,s] of ['Man','Pin','Sou',''].entries()){
 for(let [j,n] of (s?[1,2,3,4,5,6,7,8,9,'5Dora']:['Ton','Nan','Shaa','Pei','Haku','Hatsu','Chun']).entries()){
 let svg=render(React.createElement(t['Regular'+s+n]))
 await sharp(Buffer.from(svg)).resize(108,144).png().toFile('assets/t/'+'mpsz'[i]+((j+1)%10)+'.png')
 }}
await sharp(Buffer.from('<svg width="192" height="192"><rect width="192" height="192" rx="45" fill="#006451"/><rect x="39" y="23" width="114" height="146" rx="16" fill="#fffdf5"/></svg>')).composite([{input:'assets/t/z7.png'}]).png().toFile('res/drawable/icon.png')
