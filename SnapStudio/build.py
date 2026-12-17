from pathlib import Path
root=Path(__file__).resolve().parent
def load(name):return (root/name).read_text(encoding='utf-8-sig')
page=load('studio.html')
js='\n'.join(load(n+'.js') for n in ['anatomy','render','ui','files'])
assert '</script' not in js and page.count('/*SCRIPTS*/')==1
(root/'Dragon-Lord-Anatomy-Studio.html').write_bytes(page.replace('/*SCRIPTS*/',js).encode('utf-8'))
