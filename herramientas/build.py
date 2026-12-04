from pathlib import Path
import json, re, shutil, os, html, sys
from urllib.parse import urlsplit, quote
root=Path(__file__).resolve().parent.parent
out=root/'dist'
d=json.loads((root/'content/site.json').read_text())
e=lambda x:html.escape(str(x),quote=True)
def dump(x):return json.dumps(x,ensure_ascii=False,indent=2)+'\n'
url=(sys.argv[1] if len(sys.argv)>1 else os.environ.get('URL','')).rstrip('/')
if url and (urlsplit(url).scheme!='https' or not urlsplit(url).hostname or urlsplit(url).path or urlsplit(url).query or urlsplit(url).fragment or urlsplit(url).username): raise ValueError('URL pública HTTPS sin ruta')
phone=d['phone']; assert re.fullmatch(r'\d{10}',phone), 'Teléfono inválido'
for key,host in [('youtube','youtube.com'),('facebook','facebook.com'),('instagram','instagram.com')]:
 u=urlsplit(d[key]); assert u.scheme=='https' and u.hostname in (host,'www.'+host,'m.'+host) and not u.username, 'Enlace inválido: '+key
photos=[]
for p in d.get('photos',[]):
 path=p['url'].lstrip('/'); f=root/path
 assert f.resolve().is_relative_to((root/'images_1').resolve()) and f.is_file() and f.suffix.lower() in ('.jpg','.jpeg','.png','.webp'), 'Imagen inválida: '+path
 photos.append({'url':quote(path,safe='/'),'title':p['title']})
videos=[]
for v in d.get('videos') or []:
 assert re.fullmatch(r'[A-Za-z0-9_-]{11}',v['id']), 'ID de video inválido'
 videos.append(dict(v,type='youtube'))
if out.exists(): shutil.rmtree(out)
out.mkdir()
for name in ['css','js','images_1','assets','admin']: shutil.copytree(root/name,out/name)
for name in ['favicon.svg']: shutil.copy2(root/name,out/name)
for f in root.glob('google*.html'): shutil.copy2(f,out/f.name)
s=(root/'index.html').read_text()
def replace(pattern,value):
 global s
 s,n=re.subn(pattern,lambda m:m[1]+e(value)+m[2],s,count=1,flags=re.S); assert n,pattern
replace(r'(<title>).*?(</title>)',d['title'])
for prop,key in [('name="description"','description'),('property="og:title"','title'),('property="og:description"','description')]: replace(r'(<meta '+prop+r' content=")[^"]*(")',d[key])
for cls,key in [('company-location','location'),('company-lead','lead')]: replace(r'(<p class="'+cls+r'">).*?(</p>)',d[key])
replace(r'(<div class="company-details">\s*<p>).*?(</p>)',d['details'])
replace(r'(<div class="company-details">\s*<p>.*?</p>\s*<p>).*?(</p>)',d['references'])
s=s.replace('obras reales que podés conocer en persona','<strong>obras reales que podés conocer en persona</strong>',1) if 'obras reales que podés conocer en persona' in d['references'] else s
s=s.replace('https://wa.me/5492236982242','https://wa.me/549'+phone).replace('tel:+542236982242','tel:+54'+phone).replace('223 698-2242',phone).replace('Llamanos: 2236982242','Llamanos: '+phone)
for key in ['youtube','facebook','instagram']:
 s=re.sub(r'(<a class="social-icon '+key+r'" href=")[^"]+',lambda m:m[1]+e(d[key]),s)
schema={'@context':'https://schema.org','@type':'LocalBusiness','name':'Paredones Premoldeados El Patagónico','description':d['description'],'telephone':'+54 9 '+phone,'areaServed':{'@type':'City','name':'Mar del Plata'},'sameAs':[d[k] for k in ('youtube','facebook','instagram')]}
if url: schema.update(url=url+'/',image=url+'/assets/brand/og-image.jpg')
s=re.sub(r'(<script type="application/ld\+json">).*?(</script>)',lambda m:m[1]+json.dumps(schema,ensure_ascii=False).replace('<','\\u003c')+m[2],s,flags=re.S)
first=photos[0] if photos else None
image=f'<img src="{e(first["url"])}" alt="{e(first["title"])}" fetchpriority="high" style="width:100%;height:100%;object-fit:contain">' if first else ''
s=re.sub(r'(<div class="carousel-slide">).*?(</div>)',lambda m:m[1]+image+m[2],s,count=1,flags=re.S)
# Static links expose the remaining gallery images to crawlers without loading them eagerly.
links=''.join(f'<li><a href="{e(p["url"])}">{e(p["title"])}</a></li>' for p in photos)
s=s.replace('</main>','<noscript><h2>Fotografías de obras</h2><ul>'+links+'</ul></noscript></main>')
robots='User-agent: *\nAllow: /\n'
if url:
 s=s.replace('</head>',f'<link rel="canonical" href="{e(url)}/">\n<meta property="og:url" content="{e(url)}/">\n</head>')
 s=s.replace('content="assets/brand/og-image.jpg"','content="'+e(url)+'/assets/brand/og-image.jpg"')
 (out/'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{e(url)}/</loc></url></urlset>\n')
 robots+=f'Sitemap: {url}/sitemap.xml\n'
(out/'robots.txt').write_text(robots)
(out/'index.html').write_text(s)
(out/'gallery.json').write_text(dump(photos))
(out/'config.js').write_text('window.mediaConfig = '+dump({'premoldeados':{'folder':'images_1','manualMedia':videos},'global':{'transitionSpeed':800,'showMediaTypeIndicator':True,'autoSlide':False,'autoSlideInterval':7000}}).strip()+';\n')
print(f'Build OK: {len(photos)} fotos, {len(videos)} videos, URL: {url or "local"}')
