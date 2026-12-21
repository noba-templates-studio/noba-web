# Noba — web

Web de presentación de **Noba**, estudio de apps y webs a medida para autónomos y pymes.

Hecha con **HTML, CSS y JavaScript puros**: sin dependencias ni paso de compilación. Se abre directamente en el navegador y se publica sola en GitHub Pages.

## Secciones

| Sección | Qué tiene |
|---|---|
| Precarga | El logo de Noba se monta pieza a pieza con contador (solo la primera visita de cada sesión) |
| Hero | El logo formado por miles de partículas que reaccionan al ratón (y explotan al hacer clic), con palabra rotatoria |
| Marquesina | Servicios en texto gigante que acelera con el scroll |
| Estudio | Manifiesto que se ilumina palabra a palabra al hacer scroll |
| Servicios | Lista grande con vista previa flotante que sigue al cursor |
| Caso real | NobaVolt: sección fijada en la que el móvil cambia de pantalla con el scroll |
| Proceso | 4 pasos en scroll horizontal (vertical en móvil) |
| Tecnología | Herramientas que usamos |
| Precios | Tarjetas con borde de luz verde y azul que sigue al cursor |
| FAQ | Preguntas frecuentes desplegables |
| Contacto | «¿Hablamos?» animado y formulario |
| Pie | Logotipo gigante que aparece al llegar al final |

También incluye cursor personalizado, botones magnéticos, barra de progreso, reloj de España, menú móvil, páginas legales, 404, favicon, imagen para redes (`assets/og.png`), `sitemap.xml` y `robots.txt`.

Respeta la opción del sistema **«reducir movimiento»**: en ese caso desaparecen las animaciones.

## Antes de enseñarla o publicarla

1. **Datos de contacto:** edita `js/config.js` y pon el email y el WhatsApp. Mientras estén vacíos, los enlaces de contacto se ocultan y el formulario solo muestra un mensaje de agradecimiento, sin enviar nada.
2. **Textos legales:** completa lo marcado en `aviso-legal.html` y `privacidad.html` (nombre, NIF y dirección).
3. **Caso NobaVolt:** confirma con Santa Olalla que podéis mostrar su nombre.
4. **Dominio propio:** cuando lo tengáis, cambia la URL en `index.html` (`canonical`), `robots.txt` y `sitemap.xml`.

## Ver en local

Abre `index.html` con doble clic, o, para que todo funcione igual que en Internet:

```bash
python -m http.server 8000
# y abre http://localhost:8000
```

## Publicación

Cada `git push` a `main` publica la web con GitHub Actions (`.github/workflows/pages.yml`).
La primera vez, en GitHub: **Settings → Pages → Source: GitHub Actions**.

Dirección: `https://noba-templates-studio.github.io/noba-web/`

## Estructura

```
index.html          Página principal
css/styles.css      Estilos (colores en :root)
js/config.js        Email y WhatsApp
js/main.js          Animaciones e interacción
assets/             Favicon, iconos e imagen para redes
aviso-legal.html · privacidad.html · cookies.html · 404.html
```

**Colores:** negro `#0A0A0A` y crema `#FAF4ED`. El verde `#22C55E` y el azul `#3B82F6` se usan solo en los detalles.
