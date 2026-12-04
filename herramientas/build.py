from pathlib import Path
import json, re, shutil, os, html, sys, hashlib, unicodedata
from PIL import Image, ImageOps
from urllib.parse import urlsplit, quote
root=Path(__file__).resolve().parent.parent
out=root/'dist'
d=json.loads((root/'content/site.json').read_text())
e=lambda x:html.escape(str(x),quote=True)
def dump(x):return json.dumps(x,ensure_ascii=False,indent=2)+'\n'
url=(sys.argv[1] if len(sys.argv)>1 else os.environ.get('URL','')).rstrip('/')
if not url and os.environ.get('NETLIFY'): raise ValueError('Falta URL pública de producción')
if url and (urlsplit(url).scheme!='https' or not urlsplit(url).hostname or urlsplit(url).path or urlsplit(url).query or urlsplit(url).fragment or urlsplit(url).username): raise ValueError('URL pública HTTPS sin ruta')
phone=d['phone']; assert re.fullmatch(r'\d{10}',phone), 'Teléfono inválido'
for key,host in [('youtube','youtube.com'),('facebook','facebook.com'),('instagram','instagram.com')]:
 u=urlsplit(d[key]); assert u.scheme=='https' and u.hostname in (host,'www.'+host,'m.'+host) and not u.username, 'Enlace inválido: '+key
# V7.1: mejoras editoriales de valores originales, sin sobrescribir el JSON del CMS.
if d['title'] == 'Paredones premoldeados en Mar del Plata | El Patagónico':
 d['title'] = 'Paredones y cercos premoldeados en Mar del Plata | El Patagónico'
if d['description'] in (
 'Premoldeados El Patagónico. Fabricación, venta e instalación propias de paredones y cercos de hormigón en Mar del Plata y zona. Sin intermediarios. Obras reales y referencias.',
 'Premoldeados El Patagónico. Fabricación, venta e instalación propias de paredones, muros y cercos de hormigón en Mar del Plata y zona. Sin intermediarios. Obras reales y referencias.'):
 d['description'] = 'Fabricación, venta e instalación de paredones y cercos premoldeados en Mar del Plata. Sin intermediarios. Obras reales. Presupuestos al '+d['phone']+'.'
# Descripciones verificadas visualmente de las once imágenes originales, por SHA-256.
known_alts = {'2576f2799c901ed28b2f5ce4f0df15e33bf45a1b7022a750f857df5a7741ea9f': 'Detalle de paredón premoldeado con textura de bloques de piedra', '1eefb493db7613ad86b5a20cfffa3b0702c5a8a0d906556800450b0dcfe7e678': 'Cerramiento perimetral de hormigón con placas texturadas y césped', '545a0d375d21524bc83e1855990fd0687839a29594ac44be0b1bc1c8c8f03972': 'Paredón de placas premoldeadas visto desde la cara lisa y la esquina texturada', 'dfde41f94b1a3fdde5d3d8ecd568117af3a9026c2a11752e41bc86cce6e0daf4': 'Detalle de placas de hormigón con relieve horizontal y poste', '7b7002ed24f45d31f0b8665e1f84c2c3a418623590680707ea085f7121b6a312': 'Cerco premoldeado que delimita un jardín con césped', '3a098bf7ec91fae39939178b7c62a67eaccf3d5f2e01bb466c3723f8e340c356': 'Medianera de hormigón premoldeado junto a una vivienda', '2a5e2a1985cbeeebd6c4d5f590ce742f9f03e4c821f060dbc8b8b2eb0fdeae37': 'Paredón texturado de hormigón junto a un portón de madera', '8a88a4c33421551f621ca988859c586c51fffc50824c9e0f383281764b06759c': 'Detalle de paredón premoldeado con relieve de piedra horizontal', '85c1ffa1222cbcc9526754be3e55bb95b4084a9e6ecc2be5c6e7f9fe33f959be': 'Cerramiento de placas premoldeadas frente a jardín y portón de madera', '9114bd9c74d7658a4922712976fc8fa714d817d2a1e8e38863c72c0be73951d5': 'Paredón de hormigón texturado con postes verticales junto al césped', '70a552083edfafc5f175579f0f14175cbbdbeaf95c67189bf977edfb68fa6fe3': 'Cerramiento premoldeado con acceso mediante puerta de madera'}
photos=[]
for p in d.get('photos',[]):
 path=p['url'].lstrip('/'); f=root/path
 assert f.resolve().is_relative_to((root/'images_1').resolve()) and f.is_file() and f.suffix.lower() in ('.jpg','.jpeg','.png','.webp'), 'Imagen inválida: '+path
 photos.append({'url':quote(path,safe='/'),'title':p['title'],'source':path})
videos=[]
for v in d.get('videos') or []:
 assert re.fullmatch(r'[A-Za-z0-9_-]{11}',v['id']), 'ID de video inválido'
 videos.append(dict(v,type='youtube'))
if out.exists(): shutil.rmtree(out)
out.mkdir()
for name in ['css','js','images_1','assets','admin']: shutil.copytree(root/name,out/name)
for name in ['favicon.svg']: shutil.copy2(root/name,out/name)
for f in root.glob('google*.html'): shutil.copy2(f,out/f.name)
# Mantener originales y generar una URL descriptiva para cada imagen servida.
original_bytes = optimized_bytes = 0
for photo in photos:
 source = root/photo.pop('source')
 full_digest = hashlib.sha256(source.read_bytes()).hexdigest()
 digest = full_digest[:16]
 title = str(photo['title'] or '').strip()
 generic = not title or bool(re.fullmatch(r'(?:Obra de cercos y paredones premoldeados\s*[–—-]\s*)?(?:foto|imagen)\s*\d+', title, re.I))
 if generic:
  title = known_alts.get(full_digest, title or 'Fotografía de obra de El Patagónico')
  if full_digest not in known_alts: print('AVISO SEO: descripción genérica, revisar cuando se conozca la obra:',source.name)
 photo['title'] = title
 slug = unicodedata.normalize('NFKD', title).encode('ascii','ignore').decode().lower()
 slug = re.sub(r'[^a-z0-9]+','-',slug).strip('-')[:90].strip('-') or 'obra-el-patagonico'
 stem = f'seo-{slug}-{digest}'
 original_bytes += source.stat().st_size
 with Image.open(source) as raw:
  # Conservar animación y formato cuando no convenga convertir.
  oriented = ImageOps.exif_transpose(raw)
  width,height = oriented.size
  ext = {'JPEG':'.jpg','PNG':'.png','WEBP':'.webp'}.get(raw.format)
  if not ext: raise ValueError('Formato real no admitido: '+str(raw.format))
  fallback = out/'images_1'/(stem+ext)
  candidate = out/'images_1'/(stem+'-candidate.webp')
  target = fallback
  if getattr(raw,'n_frames',1)==1:
   im = oriented.copy()
   im.thumbnail((1600,1600), Image.Resampling.LANCZOS)
   im = im.convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
   im.save(candidate,'WEBP',quality=83,method=4)
   if candidate.stat().st_size < source.stat().st_size:
    target = out/'images_1'/(stem+'.webp')
    candidate.replace(target)
    width,height = im.size
   else:
    candidate.unlink()
    shutil.copy2(source,fallback)
  else:
   shutil.copy2(source,fallback)
  photo.update(url='images_1/'+target.name,width=width,height=height)
  optimized_bytes += target.stat().st_size
  # Mantener URL V7 anterior si había sido publicada (descripción original y slug de 70).
  old_title = next((str(x['title']) for x in d['photos'] if x['url'].lstrip('/') == source.relative_to(root).as_posix()),title)
  old_slug = unicodedata.normalize('NFKD',old_title).encode('ascii','ignore').decode().lower()
  old_slug = re.sub(r'[^a-z0-9]+','-',old_slug).strip('-')[:70].strip('-') or 'obra'
  if target.suffix=='.webp' and getattr(raw,'n_frames',1)==1:
   old = out/'images_1'/f'seo-{old_slug}-{digest}.webp'
   if old != target and not old.exists(): shutil.copy2(target,old)
print(f'Galería: {original_bytes:,} -> {optimized_bytes:,} bytes (archivos servidos)')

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
schema.update(alternateName='Premoldeados El Patagónico', telephone='+549'+phone,
 areaServed={'@type':'City','name':'Mar del Plata','containedInPlace':{'@type':'AdministrativeArea','name':'Buenos Aires, Argentina'}},
 hasOfferCatalog={'@type':'OfferCatalog','name':'Paredones y cercos premoldeados','itemListElement':[
 {'@type':'Offer','itemOffered':{'@type':'Service','name':name}} for name in ('Fabricación de paredones premoldeados','Venta de cercos premoldeados','Instalación de cerramientos de hormigón')]})
if url: schema.update(url=url+'/',image=url+'/assets/brand/og-image.jpg', **{'@id':url+'/#empresa'})
s=re.sub(r'(<script type="application/ld\+json">).*?(</script>)',lambda m:m[1]+json.dumps(schema,ensure_ascii=False).replace('<','\\u003c')+m[2],s,flags=re.S)
first=photos[0] if photos else None
image=f'<img src="{e(first["url"])}" alt="{e(first["title"])}" width="{first["width"]}" height="{first["height"]}" fetchpriority="high" decoding="async" style="width:100%;height:100%;object-fit:contain">' if first else ''
s=re.sub(r'(<div class="carousel-slide">).*?(</div>)',lambda m:m[1]+image+m[2],s,count=1,flags=re.S)
# Static links expose the remaining gallery images to crawlers without loading them eagerly.
links=''.join(f'<li><a href="{e(p["url"])}">{e(p["title"])}</a></li>' for p in photos)
s=s.replace('</main>','<noscript><h2>Fotografías de obras</h2><ul>'+links+'</ul></noscript></main>')
robots='User-agent: *\nAllow: /\n'
if url:
 s=s.replace('</head>',f'<link rel="canonical" href="{e(url)}/">\n<meta property="og:url" content="{e(url)}/">\n</head>')
 s=s.replace('content="assets/brand/og-image.jpg"','content="'+e(url)+'/assets/brand/og-image.jpg"')
 (out/'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{e(url)}/</loc></url></urlset>\n')
 if photos:
  entries=''.join(f'<image:image><image:loc>{e(url+"/"+p["url"])}</image:loc></image:image>' for p in photos)
  (out/'sitemap-images.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"><url><loc>'+e(url)+'/</loc>'+entries+'</url></urlset>\n')
 robots+=f'Sitemap: {url}/sitemap.xml\n'
 if photos: robots+=f'Sitemap: {url}/sitemap-images.xml\n' 
(out/'robots.txt').write_text(robots)
s=s.replace('</head>','<link rel="icon" type="image/png" sizes="48x48" href="/assets/brand/favicon-48.png">\n<meta property="og:site_name" content="Premoldeados El Patagónico">\n</head>')
if url:
 website = {'@context':'https://schema.org','@type':'WebSite','@id':url+'/#website','url':url+'/','name':'Premoldeados El Patagónico','inLanguage':'es-AR','publisher':{'@id':url+'/#empresa'}}
 s=s.replace('</head>','<script type="application/ld+json">'+json.dumps(website,ensure_ascii=False)+'</script>\n</head>')
 s=s.replace('</head>',f'<meta name="twitter:title" content="{e(d["title"])}">\n<meta name="twitter:description" content="{e(d["description"])}">\n<meta name="twitter:image" content="{e(url)}/assets/brand/og-image.jpg">\n</head>')
(out/'index.html').write_text(s)
(out/'gallery.json').write_text(dump(photos))
(out/'config.js').write_text('window.mediaConfig = '+dump({'premoldeados':{'folder':'images_1','manualMedia':videos},'global':{'transitionSpeed':800,'showMediaTypeIndicator':True,'autoSlide':False,'autoSlideInterval':7000}}).strip()+';\n')
print(f'Build OK: {len(photos)} fotos, {len(videos)} videos, URL: {url or "local"}')

# Control de integridad de salida; falla la compilación si faltan recursos SEO.
import xml.etree.ElementTree as ET
for photo in photos:
 assert (out/photo['url']).is_file() and photo['width']>0 and photo['height']>0
 assert Path(photo['url']).name.startswith('seo-')
if url:
 for name in ('sitemap.xml','sitemap-images.xml') if photos else ('sitemap.xml',): ET.parse(out/name)
 assert f'href="{e(url)}/"' in s
assert (out/'admin/config.yml').is_file()
print('Auditoría SEO V7.1: OK')
