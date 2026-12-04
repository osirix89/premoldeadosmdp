# V7 — Actualización incremental SEO y rendimiento

Base: ZIP V6 GitHub corregido. No se ha leído el repositorio vivo: comparar los archivos si hubo cambios posteriores. No reemplazar admin/, content/site.json, fotos, netlify.toml ni archivos de verificación Google. Conservar una copia de los archivos anteriores.

## Instalación
Copiar solamente herramientas/build.py, js/main.js y requirements.txt a las rutas equivalentes del repositorio; confirmar los tres cambios en main. Si requirements.txt ya existe, combinar dependencias en vez de borrarlo. Netlify usa requirements.txt para instalar Pillow. Mantener build command `python3 herramientas/build.py` y publish directory `dist`.

Prueba local (desde la raíz, con entorno virtual Python):

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python herramientas/build.py https://premoldeadosmdp.netlify.app
python -m http.server 8000 --directory dist
```

Abrir http://localhost:8000, recorrer todas las imágenes y videos; comprobar Android y escritorio. No subir dist ni .venv a GitHub. Si Netlify falla, revisar Deploy log; restaurar los archivos previos si es necesario.

## Cambios
- Sitemap de imágenes, generado desde content/site.json, y referencia en robots.txt.
- Derivados WebP de hasta 1600 px, calidad 83, solo si son más pequeños que el original; nombres derivados de la descripción y hash del archivo. Se preservan los originales y rutas antiguas. La mejora de almacenamiento no es el objetivo: el directorio publicado contiene ambos.
- Dimensiones, primera imagen prioritaria, carga de fotos y videos al seleccionar la diapositiva; sin temporizadores ficticios de progreso.
- LocalBusiness ampliado con identificador, servicios y zona, sin inventar dirección, horarios, opiniones ni precios. Favicon PNG 48px y nombre del sitio en Open Graph.
- Preservación de archivos google*.html y copiado sin modificación del CMS.

## SEO editorial (desde CMS, opcional)
Título recomendado: Paredones y cercos premoldeados en Mar del Plata | El Patagónico
Descripción: Fabricación e instalación de paredones y cercos premoldeados en Mar del Plata. Sin intermediarios. Obras reales. Presupuestos al 2236982242.
Describir cada fotografía según su contenido real. No cambiar URLs de origen de las fotos por las de los derivados generados.

## Después de publicar
Comprobar Published en Netlify y abrir /, /admin/, /robots.txt, /sitemap.xml, /sitemap-images.xml. Comprobar que los enlaces de imágenes del XML respondan 200. En Search Console enviar sitemap-images.xml (mantener sitemap.xml). Cuando se restablezca la cuota, solicitar indexación de la portada. Medir PageSpeed móvil/escritorio antes y después. La indexación no está garantizada.

## Pruebas realizadas y límites
Compilación local de la base V6 corregida: 11 fotos y 2 videos. Galería original 2.834.625 bytes, derivados seleccionados 2.801.955 bytes (1,15% menos en total, sin contar el beneficio de carga bajo demanda). XML parseable, rutas de imágenes existentes, JSON-LD parseable, CMS copiado sin cambio, sintaxis JS con node --check. No se probó el navegador, OAuth, despliegue real, Core Web Vitals ni indexación. La base no incluye ediciones posteriores hechas desde CMS, por lo que no se distribuye content/site.json. No se añade analítica ni medición de conversiones sin elegir proveedor y política de privacidad.

Referencias: https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps ; https://developers.google.com/search/docs/appearance/google-images ; https://developers.google.com/search/docs/appearance/structured-data/local-business ; https://docs.netlify.com/build/configure-builds/manage-dependencies/
