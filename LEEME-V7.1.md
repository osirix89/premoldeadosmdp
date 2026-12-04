# El Patagónico V7.1 — SEO automático

Actualización incremental sobre V7. Subir `herramientas/build.py`, `js/main.js`, `requirements.txt` y este documento a la raíz del repositorio, respetando sus rutas. No borrar archivos existentes. No subir dist. Si requirements.txt tiene otras dependencias, conservarlas.

- Compilación: `python3 herramientas/build.py https://premoldeadosmdp.netlify.app` (Netlify obtiene URL de su entorno).
- Mantiene admin/, content/site.json, originales, CSS, HTML fuente, configuración Netlify y archivos google*.html.
- Corrige títulos y descripción SEO originales conocidos al compilar; respeta valores personalizados. El CMS sigue mostrando los valores fuente, no los valores derivados.
- Para las 11 imágenes originales, descripciones verificadas visualmente por SHA-256 si la descripción fuente es genérica. No se infiere ubicación de una foto. Fotos nuevas usan la descripción disponible; se avisa si es genérica. No hay reconocimiento automático de contenido nuevo.
- Todos los medios de la galería reciben nombres descriptivos con hash. Si WebP es menor se utiliza; si no, se copia el original con nombre SEO y extensión real. Se conservan animaciones. Se mantienen originales y alias WebP de V7 cuando corresponde, a costa de mayor espacio publicado.
- Sitemap principal e imágenes, canonical, LocalBusiness, WebSite y tarjetas sociales. Conserva carga bajo demanda de V7.
- Pruebas locales: 11 fotos y 2 videos; 11 nombres SEO; XML válido; existencia de archivos; 2.834.625 -> 2.801.955 bytes de imágenes servidas (no peso total de dist).
- Tras Published comprobar /, /sitemap.xml, /sitemap-images.xml, /robots.txt, /gallery.json, /admin/. En Search Console enviar ambos sitemaps. No hay garantía de indexación ni ranking. No se verificó despliegue remoto o rendimiento real.
- Fuentes: https://developers.google.com/search/docs/appearance/google-images y https://developers.google.com/search/docs/appearance/title-link
