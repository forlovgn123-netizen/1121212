"""Export a fully offline self-contained HTML without changing game code semantics."""
import base64,mimetypes,json,re,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
game=root/'game'
target=Path(sys.argv[1]).resolve()
assets={f.name:'data:'+mimetypes.guess_type(f.name)[0]+';base64,'+base64.b64encode(f.read_bytes()).decode() for f in sorted((game/'assets').iterdir())}
css=(game/'style.css').read_text()
for name,url in assets.items():css=css.replace("url('assets/"+name+"')","url('"+url+"')")
scripts=[]
for n in ['cards','engine','art','effects','ui']:
 s=(game/'src'/f'{n}.js').read_text()
 if n=='art':
  s=s.replace("const ASSETS='assets/';\nfunction assetURL(name){return ASSETS+name}","const EMBEDDED_ASSETS="+json.dumps(assets,separators=(',',':'))+";\nfunction assetURL(name){return EMBEDDED_ASSETS[name]}")
 scripts.append('<script>\n'+s+'\n</script>')
html=(game/'index.html').read_text()
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html=re.sub(r'<script defer src="src/[^"]+"></script>','',html)
html=html.replace('</body>','\n'.join(scripts)+'</body>')
target.parent.mkdir(parents=True,exist_ok=True);target.write_text(html)
print(target, target.stat().st_size,'bytes')
