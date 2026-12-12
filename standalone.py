from pathlib import Path
import base64,html,shutil,json
a=Path('assets')
dest=Path('build/assets')
s=(a/'index.html').read_text().replace('LICENSE_TEXT',html.escape((a/'license.txt').read_text()))
images={f.stem:'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (a/'t').glob('*.png')}
for name in ['core','score','ui','model','scan']:
 js=(a/(name+'.js')).read_text().replace("loadPhoto('t/'+p+'.png')","loadPhoto(icons[p])").replace('src="t/\'+p+\'.png"','src="\'+icons[p]+\'"')
 if name=='ui':js='const icons='+json.dumps(images)+';\n'+js
 s=s.replace('<script src="'+name+'.js"></script>','<script>'+js+'</script>')
Path('HaiScan.html').write_text(s)
dest.mkdir(exist_ok=True)
(dest/'index.html').write_text(s)
