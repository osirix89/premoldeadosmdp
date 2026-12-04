# El Patagónico V6 — sitio autoadministrable

Configuración de publicación actualizada.

## Probar en tu PC
Desde esta carpeta: `python3 herramientas/build.py` y luego `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`. Abrir http://localhost:8000. El panel remoto requiere OAuth.

## Publicar con GitHub y Netlify (una sola vez)
1. Crear un repositorio privado en https://github.com/new, por ejemplo `el-patagonico`, rama `main`. Subir el contenido de esta carpeta, no el ZIP ni `dist` (usar Git o Upload files). No subir secretos.
2. Editar `admin/config.yml`: reemplazar `osirix89/premoldeadosmdp` por `TU_USUARIO/el-patagonico`. Si la rama es otra, modificar `branch`. Guardar (commit).
3. En Netlify, usar el proyecto existente para conservar su URL: Project configuration > Build & deploy > Continuous deployment > Link repository (si no existe, crear proyecto Import an existing project). Autorizar GitHub y elegir el repositorio. Build command `python3 herramientas/build.py`; publish directory `dist`; rama `main`. Netlify detecta netlify.toml. No usar Drop para las siguientes actualizaciones: no ejecuta el build.
4. En https://github.com/settings/developers > OAuth Apps > New OAuth App: nombre El Patagónico CMS, Homepage URL = URL real de Netlify, Authorization callback URL = https://api.netlify.com/auth/done. Registrar y generar Client Secret.
5. En Netlify, Project configuration > Security > OAuth > Authentication providers > Install provider > GitHub. Pegar Client ID y Client Secret allí (nunca en archivos ni chats). Guardar.
6. Abrir https://TU-SITIO.netlify.app/admin/ y entrar con GitHub. Solo cuentas con permiso de escritura en el repositorio pueden publicar. Activar 2FA en GitHub. La pantalla de login es pública, no los permisos de edición.
7. En Sitio web > Página principal y galería, editar campos o añadir fotografía, subir JPG/PNG/WebP y escribir su descripción real. Guardar/publicar. Netlify reconstruye el sitio tras el commit. Comprobar Deploys y revisar página pública. Las fotos eliminadas de la lista dejan de aparecer, pero el archivo puede quedar en el repositorio; eliminar archivos con cuidado desde la biblioteca o GitHub.
8. Para recuperar una versión, revertir el commit en GitHub; un nuevo deploy restablecerá el contenido. No usar herramientas/actualizar.py de V5: la fuente editable ahora es content/site.json.

## Google
Netlify proporciona URL de producción al build, que genera canonical, Open Graph, robots.txt y sitemap.xml automáticamente. Si tenés archivo de verificación HTML de Search Console, subirlo a la raíz del repositorio (google*.html); se copia a dist. Mantener la URL existente si ya la registraste. En https://search.google.com/search-console/ agregar propiedad Prefijo de URL con HTTPS, verificar, enviar sitemap.xml y solicitar indexación desde Inspección de URL. Enlazar la web desde perfiles oficiales de redes y Google Business Profile. No se garantiza indexación o ranking.

## Mantenimiento
Los textos SEO y comerciales, teléfono, redes, fotos y videos se editan en el CMS. El teléfono usa 10 dígitos argentinos y los videos el ID de 11 caracteres. Para fotos, usar nombres descriptivos y WebP/JPG optimizado antes de subir; no hay compresión automática. La vista móvil es una página vertical, no una pantalla sin scroll. Las 11 fotos y 2 videos de V5 se conservan. Enlaces sociales heredados sin verificación externa. Las fotos nuevas todavía no fueron recibidas.

## Documentación oficial
- https://decapcms.org/docs/github-backend/
- https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/
- https://docs.netlify.com/start/quickstarts/deploy-from-repository/

Validación local: build y sintaxis JS. El login, la interfaz CMS y publicación remota requieren las cuentas del propietario y no se han probado en producción.
