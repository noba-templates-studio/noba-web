# Noba — web

Web de **Noba**, agencia de marketing en Burgos con tres áreas: **web y apps**, **audiovisual** y **marketing**. En español e inglés, con 3D que se gira arrastrando, transiciones entre páginas y scroll con inercia.

**En línea:** https://noba-templates-studio.github.io/noba-web/

## Qué tiene

| Página | Contenido |
|---|---|
| Inicio | Logo 3D, las tres áreas, portátil y móvil 3D (web y apps), cámara de cine y dron 3D (audiovisual), móvil de redes 3D (marketing), sinergia entre áreas, recomendador rápido, proceso, Sobre Noba, **mapa 3D de Burgos**, blog, FAQ y contacto |
| Web y apps | Servicios, portátil y móvil 3D con una plantilla y las plantillas por sector |
| Audiovisual | Cámara de cine 3D, qué grabamos (eventos, fiestas, publicidad, redes, dron), **mesa de edición interactiva**, dron 3D, equipo, showreel (próximamente) y proceso |
| Marketing | Móvil de redes 3D, servicios, método en ciclo y **plan de ejemplo** interactivo por objetivo |
| Plantillas | 6 webs de ejemplo completas, cada una con su propio elemento 3D |
| Tu proyecto | Elige web, plantilla, app, vídeo, marketing o todo → preguntas según lo elegido → propuesta (y plantilla personalizada si hay web) → envío |
| Sobre Noba | Historia, los tres primos y sus áreas, valores, aspiraciones y mapa de Burgos |
| Blog | 3 artículos en cada idioma |
| Legal | Aviso legal, privacidad y cookies (plantillas para completar) |

Además: transiciones entre páginas con telón, scroll con inercia, cursor propio, SEO local para Burgos (datos estructurados, `sitemap.xml` con idiomas) y analítica sin cookies opcional. Respeta la opción «reducir movimiento» del sistema.

## Configuración: `config.json`

Todo lo que cambia de un sitio a otro está en un solo archivo:

```json
{
  "siteUrl": "https://noba-templates-studio.github.io/noba-web",
  "basePath": "/noba-web/",
  "email": "hola@tudominio.es",
  "whatsapp": "34600111222",
  "web3formsKey": "la-clave-de-web3forms",
  "bookingUrl": "https://calendly.com/tu-usuario",
  "analytics": { "provider": "cloudflare", "id": "tu-token" }
}
```

- **web3formsKey:** la clave de [web3forms.com](https://web3forms.com). Con ella, los formularios llegan directamente a vuestro correo. Sin ella, se abre el correo del visitante (si hay `email`) o solo se muestra un agradecimiento.
- **bookingUrl:** el enlace de vuestro calendario (Calendly, Cal.com…) para «Reservar una llamada». Si está vacío, el botón lleva al formulario.
- **analytics:** `provider` puede ser `cloudflare`, `goatcounter` o `umami`, con su identificador en `id`. Vacío = sin analítica.
- **Dominio propio:** cambiad `siteUrl` (por ejemplo `https://noba.es`) y `basePath` a `/`.

## Dónde se editan los textos

Los textos están en `src/templates/`, con los dos idiomas juntos:

```html
{{ t('Texto en español', 'Text in English') }}
```

- Páginas: `src/templates/pages/` (inicio, proyecto, sobre, blog, legal…)
- Plantillas de sector: `src/templates/demos/`
- Artículos del blog: `src/blog/es/` y `src/blog/en/` (Markdown)
- Preguntas del recomendador y del cuestionario: `src/data/quiz.json` y `src/data/proyecto.json`
- Estilos: `static/css/styles.css` (colores en `:root`)

## Publicar

Basta con `git push` a `main`: GitHub Actions genera la web y la publica (`.github/workflows/pages.yml`).

## Verla en local

```bash
pip install jinja2 markdown
python build.py
cd dist && python -m http.server 8000
# abrir http://localhost:8000
```

## Escenas 3D

El código está en `src/3d/` y ya va empaquetado en `static/js/3d/`. Solo hay que volver a empaquetarlo si se cambia algo de `src/3d/`:

```bash
npm install
npm run build:3d
```

Usa [Three.js](https://threejs.org) (licencia MIT).
