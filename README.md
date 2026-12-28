# FRESH & CLEAN Lavandería

**Universidad del Caribe (UNICARIBE)** · **Taller de Programación II** · **Grupo 1**

**Tema 1** · Página web para una lavandería

[Sitio publicado en GitHub Pages](https://gallaghermarte.github.io/fresh-clean-lavanderia/) · [Repositorio de GitHub](https://github.com/GallagherMarte/fresh-clean-lavanderia)

Proyecto académico que presenta una lavandería ficticia. Su objetivo es ofrecer una página adaptable a distintos dispositivos donde se puedan consultar los servicios y simular una solicitud.

![Página de inicio de Fresh & Clean en producción](docs/capturas/inicio.png)

## Funcionalidades

- Catálogo de servicios, precios de muestra e información de contacto ficticia.
- Galería ampliable con navegación por teclado y cuatro YouTube Shorts con reproductor integrado y enlace directo.
- Formulario con validación y resumen antes de confirmar. Las solicitudes se guardan en el navegador y se pueden consultar después de recargar la página.

## Tecnologías y estructura

HTML5, CSS, JavaScript, Bootstrap 5 y Bootstrap Icons. GitHub Actions valida los cambios y despliega el sitio estático en GitHub Pages desde `main`.

```text
index.html               Página principal
css/ y js/               Estilos e interacciones
assets/                  Ilustraciones, iconos y dependencias locales
scripts/validate_site.py Validador del sitio
.github/workflows/       Validación y despliegue
docs/capturas/           Evidencia visual
```

## Ejecución local

Desde la raíz del repositorio, ejecuta `python3 -m http.server 8000` y abre [http://localhost:8000/](http://localhost:8000/). En Windows, también puedes usar `py -3 -m http.server 8000`.

Para verificar el sitio, ejecuta `python3 scripts/validate_site.py` y `node --check js/script.js`.
