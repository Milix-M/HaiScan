const es=require('esbuild'),fs=require('fs')
es.build({stdin:{contents:"window.M=require('@kobalab/majiang-core')",resolveDir:process.cwd()},bundle:true,minify:true,outfile:'assets/core.js',plugins:[{name:'bonus',setup(b){
 b.onLoad({filter:/lib\/hule\.js$/},({path})=>({contents:fs.readFileSync(path,'utf8').replace('for (let mianzi of hule_mianzi(shoupai, rongpai))','post_hupai.push(...(param.extra || [])); for (let mianzi of hule_mianzi(shoupai, rongpai))')}))
}}]})
