# FRESH & CLEAN LAVANDERÍA

Proyecto académico ficticio de una página estática para una lavandería. No incluye backend: el formulario de demostración guarda las solicitudes únicamente en el almacenamiento local del navegador y no las envía a la empresa ni a un servidor.

## Tecnologías

- HTML, CSS y JavaScript vanilla.
- Bootstrap 5 y Bootstrap Icons, servidos desde archivos locales.
- GitHub Pages como opción de publicación estática.
- YouTube Shorts integrados mediante reproductores oficiales en modo de privacidad mejorada.

## Estructura

```text
.
├── assets/                 # Ilustraciones, favicon y dependencias locales
├── css/styles.css          # Estilos y puntos de quiebre responsive
├── js/script.js            # Formulario, galería y almacenamiento local
├── index.html              # Página de inicio
├── scripts/validate_site.py
└── .github/workflows/pages.yml
```

## Ejecución local

Desde la raíz del repositorio, inicia un servidor estático:

```sh
# Windows
py -3 -m http.server 8000

# macOS / Linux
python3 -m http.server 8000
```

Abre `http://localhost:8000/` en el navegador. Verifica las rutas locales y los reproductores con:

```sh
py -3 scripts/validate_site.py
node --check js/script.js
```

En macOS o Linux, reemplaza `py -3` por `python3`. Para generar una copia lista para Pages, el directorio de salida debe ser nuevo y estar dentro del repositorio:

```sh
py -3 scripts/validate_site.py --output-dir _site
```

En macOS o Linux:

```sh
python3 scripts/validate_site.py
node --check js/script.js
python3 scripts/validate_site.py --output-dir _site
```

## GitHub Pages

La URL esperada es <https://gallaghermarte.github.io/fresh-clean-lavanderia/>.

El workflow **Prepare and deploy GitHub Pages** valida y prepara el artefacto en cada `push` a `main`; ese evento no publica el sitio. El job de publicación solo puede ejecutarse mediante `workflow_dispatch` y requiere marcar explícitamente `publish`. Antes de usar esa opción, el propietario debe autorizar la publicación, configurar **Settings → Pages → Build and deployment → Source: GitHub Actions**, y establecer un revisor obligatorio para el entorno `github-pages` si quiere que GitHub solicite aprobación del propietario antes de desplegar. Este repositorio no habilita Pages ni ejecuta un despliegue automáticamente.

La página y el formulario pueden probarse localmente sin configurar Pages. Las solicitudes del formulario permanecen en el navegador donde se crean.
