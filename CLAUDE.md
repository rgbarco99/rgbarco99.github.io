# CLAUDE.md

Portfolio y blog personal de Rubén García. Web estática en HTML, CSS y JavaScript sin framework, sin dependencias npm, sin build y sin tests. GitHub Pages publica la rama `main` en https://rgbarco99.github.io/: **un push a `main` es un despliegue** (~1 min).

El repositorio es público. Nada de contraseñas, tokens ni textos privados en claro, tampoco en los commits.

## Reglas de trabajo

### No salir de la carpeta del repositorio

No leas, escribas, ejecutes ni descargues nada de fuera de esta carpeta sin permiso explícito de Rubén. Antes de hacerlo, pide permiso diciendo **a dónde** quieres acceder (ruta o URL exacta), **por qué** hace falta y si es para leer o para escribir. Espera la respuesta: el permiso vale solo para eso, no para accesos posteriores.

- Lo más delicado son las carpetas personales de Descargas e Imágenes: nunca sin consentimiento explícito. `.claude/settings.json` obliga además a que Claude Code pregunte; no quites esas reglas ni busques otra vía para llegar a ellas.
- Cuenta como fuera: otras carpetas del equipo, la carpeta temporal y la de memoria de Claude, webs y APIs externas, paquetes de npm y programas como Chrome para hacer pruebas.
- No cuenta: usar `git`, `node`, `python` y la terminal sobre ficheros del repo, ni `fetch` y `pull` contra su `origin`.
- Si necesitas ficheros temporales, créalos dentro del repo, bórralos al terminar y no los subas.

### Cómo explicar los cambios

Rubén es programador y quiere aprender mientras trabajáis. Al terminar un cambio, explica en este orden:

1. **A nivel de usuario**, breve: qué se nota en la web y dónde verlo.
2. **A nivel técnico**: qué ficheros y funciones cambian, cómo funciona, por qué esa solución y no otra, y qué concepto o API merece la pena mirar. Enlaza las líneas y nombra las técnicas para que pueda buscarlas.

Di también qué se ha probado, qué no y qué queda pendiente.

## Comandos

```bash
python -m http.server 8000   # servir en local; con file:// fallan los fetch y los módulos
node bump-version.mjs        # actualiza ?v= de CSS y JS en los HTML
```

## Antes de tocar nada: `git pull`

Los paneles `*-admin.html` hacen commits directos en `main` desde el navegador (API de GitHub), así que el local se queda atrás a menudo. Haz `git pull --ff-only` al empezar y otra vez antes de hacer push.

## Páginas

| Página | Panel | Datos | Versión |
|---|---|---|---|
| `index.html` (recomendaciones) | `recs-admin.html` | `js/recommendations.json` | `js/recommendations-version.json` |
| `projects.html` | `projects-admin.html` | `js/projects.json` | `js/projects-version.json` |
| `certificados.html` | `certs-admin.html` | `js/certs.json` | `js/certs-version.json` |
| `blog.html`, `blog-post.html?id=` | `blog-admin.html` | `js/data.json` | `js/data-version.json` |

La lógica propia de cada página está en un `<script>` dentro de su HTML. Lo compartido está en `js/`:

- `main.js`: tema, menú, animaciones `.reveal`, y lo de `index.html` (máquina de escribir, partículas, contadores, skills, clientes, modal del CV, carrusel de recomendaciones). Va en una IIFE y se carga al final en todas las páginas. No repitas en las páginas lo que ya hace.
- `i18n.js`: traducciones es/en/fr y `window.i18n`.
- `admin-auth.js`: sesión de administrador, token, publicación y control de concurrencia (`window.adminAuth`). Necesita `blog-crypto.js` cargado antes.
- `blog-crypto.js`: AES-256-GCM + PBKDF2 (310 000 iteraciones).
- `admin-ui.js`: interfaz común de los paneles (`window.adminUI`): acceso, menú lateral, ajustes de token y contraseña, barra de publicación, avisos, diálogos, filas y editor. Necesita `admin-auth.js` cargado antes y `<body class="admin" data-section="…">`.
- `markdown.js`: Markdown mínimo, usado por los posts y las fichas de proyecto y por sus vistas previas.
- `projects-view.js`: tarjeta y ficha de proyecto, comunes a la página pública y al panel. El modelo de datos está documentado en su cabecera.
- `dataSkills.js`: constantes `SKILLS` y `CLIENTS` de la portada.
- `vendor/pdfjs/`: pdf.js para las miniaturas de PDF en `certs-admin.html`. No editar.

`css/styles.css` es la hoja de toda la web: variables en `:root`, modo claro en `[data-theme="light"]`. `css/admin.css` se carga después y solo en los paneles; ahí están los tokens de espaciado, tipografía, acción y estado, y los componentes de administración.

### Cómo está hecho un panel

- Cada `*-admin.html` solo tiene lo suyo: la lista (`#view-list`), el formulario (`#view-edit`) y los datos. Lo común lo pinta `admin-ui.js`; no lo copies en los paneles.
- Lista y editor son vistas excluyentes: mientras se edita no hay botón de crear ni de publicar a la vista. El editor lo abre `editor.open()` y lo cierra `createEditor()`, que pregunta antes de descartar en cualquier salida (volver, «atrás», cerrar sesión, recargar). No cierres ni vacíes el formulario por otro camino.
- Lo que no sea un campo del formulario (etiquetas, imágenes) debe salir en `state()`: si no, sus cambios no cuentan como «sin guardar».
- Avisos, confirmaciones y preguntas con `ui.alert`, `ui.confirm` y `ui.prompt`, no con los del navegador. `ui.alert` recibe texto, no HTML.

## Datos y publicación

- Las páginas leen primero `*-version.json` (`{"t": <ms>}`) sin caché y después `*.json?t=<t>`. **Si editas un JSON de datos a mano, cambia también su `t` por un valor mayor** (`Date.now()`): los paneles lo usan para detectar que alguien publicó entretanto.
- Los paneles guardan borradores en `localStorage` (`_blog_*`, `_certs_*`, `_projects_*`, `_recs_*`) hasta pulsar «Publicar». Los borradores tienen prioridad sobre lo publicado, también en las páginas públicas de ese navegador (en `projects.html`, solo con sesión de admin). Si algo no coincide en local, mira ahí.
- `projects-admin.html` publica todo en un commit con `adminAuth.commitFiles()` y sube las imágenes a `assets/img/projects/<id>/`. Blog, certificados y recomendaciones usan `adminAuth.publishData()`: datos y versión en el mismo commit. No los publiques por separado: si falla el segundo, los paneles abiertos no detectan el cambio y pueden sobrescribirlo.
- `certs.json` lleva los PDF y miniaturas en base64 (casi 1 MB). No lo vuelques entero al leerlo.

## Autenticación y cifrado

- No hay backend. `js/admin-config.json` guarda, cifrados con la contraseña de admin, el token de GitHub (`tokenEnc`) y una clave maestra (`keyEnc`). La contraseña es válida si descifra el token. No edites ese fichero a mano.
- Con `tokenEnc: null`, los paneles muestran la configuración inicial.
- Los posts privados llevan título, cuerpo y metadatos (`encryptedMeta`: fecha, etiquetas, emoji e imágenes) cifrados con la contraseña del post, que a su vez va cifrada con la clave maestra (`adminEncryptedPw`). Perder `keyEnc` impide al admin recuperar esas contraseñas.
- En `data.json` no puede haber `date`, `tags`, `emoji` ni `images` en un post privado. Usa `blogCrypto.sealMeta()` y `decryptMeta()`, y no guardes los datos descifrados en el post. Los posts anteriores a este formato se cifran al publicar desde `blog-admin.html`.
- Los ids de posts nuevos son aleatorios y los privados se publican al final, ordenados por id, para no delatar la fecha. No cambies los ids existentes: rompería los enlaces compartidos.
- `visibility: "hidden"` solo quita el post del listado; sigue en `data.json`.
- `blog.html` y `blog-post.html` aún admiten posts en formato antiguo (`isLegacyPost`).

## Diseño e interfaz

El nivel exigido es el de un diseñador y programador web experto. Cada decisión estética o funcional tiene un propósito que se pueda explicar. Prioridades: usabilidad, elegancia, rendimiento y atención al detalle.

### Principios

- **Human-Centered Design y UI/UX:** parte de lo que la persona quiere hacer. Patrones conocidos, acciones claras, errores que explican cómo resolverse y estados vacíos útiles.
- **Design System y Atomic Design:** construye de menor a mayor (token → botón o etiqueta → tarjeta o formulario → sección). Antes de crear un componente, busca uno en `styles.css` y amplíalo con una variante.
- **Gestalt y jerarquía visual:** agrupa por proximidad y semejanza, alinea, y deja una sola acción principal por zona.
- **Nada genérico de interfaz hecha por IA:** evita degradados, brillos, cristal esmerilado y emojis puestos por costumbre, rejillas de tarjetas idénticas y textos de relleno. Conserva la identidad del sitio (Space Grotesk e Inter, violeta y cian).

### Reglas al escribir CSS y componentes

- **Tokens:** colores, radios, sombras, espaciados y tiempos salen de variables en `:root`, con su valor para el modo claro. Nada de valores sueltos ni `style=""` nuevos.
- **Espaciado:** cuadrícula de 8 px (8, 16, 24, 32, 48, 64…). 4 px solo para ajustes finos dentro de un componente.
- **Tipografía:** escala corta y coherente; títulos con `--font-heading` y texto con `--font-body`.
- **Estados:** todo control interactivo define `hover`, `focus-visible`, `active` y `disabled`, y `loading` si lanza algo asíncrono. En `loading` se bloquea el doble envío, se mantiene el tamaño y se avisa con `aria-busy` o `aria-live`.
- **Movimiento:** microinteracciones de 150 a 300 ms con curvas naturales (`--transition` o un token nuevo, no `linear`). Anima `transform` y `opacity`, no medidas que recalculen el diseño. Respeta `prefers-reduced-motion`.
- **Responsive:** desde 320 px, sin scroll horizontal y sin depender de `hover` en táctil.
- **Accesibilidad WCAG 2.2 AA:** contraste de 4,5:1 en texto (3:1 en texto grande y controles), foco siempre visible y no tapado por el menú fijo, objetivos de al menos 24×24 px (mejor 44×44), todo usable con teclado, HTML semántico antes que ARIA y modales que atrapan y devuelven el foco.
- **Rendimiento:** sin dependencias para lo que resuelve CSS o JS nativo, imágenes con dimensiones y `loading="lazy"`, y sin saltos de diseño.

### Punto de partida

El código actual todavía no cumple todo esto. Al tocar una zona, déjala conforme a estas reglas; no rehagas de paso lo que no se ha pedido.

Los paneles ya las cumplen (`css/admin.css` sirve de referencia). Lo pendiente está en la parte pública:

- Los tokens de espaciado solo existen en `admin.css`, y muchas medidas de `styles.css` no siguen la cuadrícula de 8 px.
- `styles.css` no define estados `:active`, solo tiene un `:focus-visible` (`.project-card`) y varios `outline: none`.
- `styles.css` no contempla `prefers-reduced-motion`; en la parte pública solo lo respeta el carrusel de recomendaciones, en `main.js`.
- Contraste insuficiente en modo oscuro: `--text-muted` sobre `--bg-primary` (3,0:1) y blanco sobre `--accent-purple` (3,8:1; sobre `--accent-cyan`, 1,5:1).

## Convenciones

- Interfaz, comentarios y mensajes de commit en español. Los commits automáticos de los paneles van con prefijo (`blog:`, `certs:`, `projects:`, `recs:`, `admin:`).
- Todo texto público nuevo lleva `data-i18n` (o `data-i18n-ph`, `data-i18n-aria`) y su clave en **es, en y fr**. Lo pintado por JS debe repintarse con el evento `langchange`. Los paneles están solo en español.
- El menú y el pie están copiados en cada HTML público: un cambio ahí se hace en todos. Los paneles tienen su propio menú, en `admin-ui.js`.
- Escapa los datos que metas con `innerHTML` (`adminUI.esc` en los paneles, `projectsView.esc` en proyectos).
- Comprueba los cambios visuales en modo oscuro y claro, y en móvil.
- Si cambias CSS o JS, sube el `?v=` antes del commit. `bump-version.mjs` lo hace en todos los HTML de la raíz con el hash de HEAD, es decir, el del commit anterior.

`generate-demo-posts.mjs` es un resto: genera un `js/data.js` que ya no existe, en el formato antiguo de posts.
