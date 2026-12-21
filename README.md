# Noba — web

Web de **Noba**, estudio de diseño web y apps en Burgos. En español e inglés, con plantillas por sector, 3D, transiciones entre páginas y scroll con inercia.

**En línea:** https://noba-templates-studio.github.io/noba-web/

## Qué tiene

| Página | Contenido |
|---|---|
| Inicio | Logo 3D con fondo animado, servicios, **portátil y móvil 3D** que muestran las plantillas con el scroll, recomendador rápido (6 preguntas), proceso, resultados (NobaVolt), avance de Sobre Noba, **mapa 3D de Burgos**, blog, FAQ y contacto |
| Plantillas | 5 webs de ejemplo completas: NOCTA (discoteca), Brasa & Barra (gastrobar), Lumen Dental (clínica), Hábitat (reformas) y Atelier Nº5 (estética), cada una con su propio elemento 3D |
| Tu proyecto | Cuestionario completo (6 pasos) → recomendación → **configurador en vivo** con portátil y móvil en 3D → envío del proyecto |
| Sobre Noba | Historia, equipo (tres primos), valores, aspiraciones y mapa de Burgos |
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
