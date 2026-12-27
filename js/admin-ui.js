/* =====================================================================
   admin-ui.js — Interfaz común de los paneles (*-admin.html)

   Pinta lo que es igual en los cuatro (acceso, menú, ajustes, barra de
   publicación y barra del editor) y ofrece las piezas que cada panel usa:
   avisos, diálogos, etiquetas, filas y el editor.

   Los datos y su publicación siguen en cada panel y en admin-auth.js.
   Requiere js/admin-auth.js antes, y <body class="admin" data-section="…">.

   El editor es el único que decide cuándo se cierra el formulario: ninguna
   salida (volver, «atrás» del navegador, cerrar sesión, cerrar la pestaña)
   descarta texto sin preguntar.
   ===================================================================== */

window.adminUI = (() => {

  const SECTIONS = [
    { id: 'blog',     label: 'Blog',            page: 'blog-admin.html',     view: 'blog.html',                  icon: 'pen',    keys: ['_blog_local_posts', '_blog_deleted_posts'] },
    { id: 'projects', label: 'Proyectos',       page: 'projects-admin.html', view: 'projects.html',              icon: 'folder', keys: ['_projects_local_items', '_projects_deleted_items'] },
    { id: 'certs',    label: 'Certificados',    page: 'certs-admin.html',    view: 'certificados.html',          icon: 'award',  keys: ['_certs_local_items', '_certs_deleted_items'] },
    { id: 'recs',     label: 'Recomendaciones', page: 'recs-admin.html',     view: 'index.html#recommendations', icon: 'quote',  keys: ['_recs_local_items', '_recs_deleted_items'] },
  ];
  const section = SECTIONS.find(s => s.id === document.body.dataset.section);

  /* ── Utilidades ──────────────────────────────────────────────────── */
  const $   = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const fmtDate = d => d
    ? new Date(d + 'T12:00:00').toLocaleDateString('es', { year: 'numeric', month: 'short', day: 'numeric' })
    : 'Sin fecha';

  const ICONS = {
    pen:    '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
    folder: '<path d="M3 7a2 2 0 012-2h4l2 3h8a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    award:  '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
    quote:  '<path d="M21 12a8 8 0 01-8 8H4l2-3.5A8 8 0 1121 12z"/>',
    gear:   '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    sun:    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>',
    moon:   '<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>',
    out:    '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
    open:   '<path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h4"/>',
    back:   '<path d="M19 12H5M12 5l-7 7 7 7"/>',
    left:   '<path d="M15 6l-6 6 6 6"/>',
    right:  '<path d="M9 6l6 6-6 6"/>',
    plus:   '<path d="M12 5v14M5 12h14"/>',
    link:   '<path d="M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1.5-1.5"/>',
    trash:  '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    close:  '<path d="M6 6l12 12M18 6L6 18"/>',
    check:  '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert:  '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5M12 16v.5"/>',
    eye:    '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18M10 5.2A11 11 0 0112 5c6.500 0 10.500 7 10.500 7a18 18 0 01-3 3.700M6.200 6.500A17.500 17.500 0 001.500 12S5.500 19 12 19a10.500 10.500 0 004.800-1.200"/>',
    lock:   '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    file:   '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5"/>',
    user:   '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  const isQuotaError = err => !!err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014);

  const PUBLISHED_MSG = 'Publicado. La web se actualizará en cerca de un minuto.';
  const CONFLICT_MSG  = 'Alguien ha publicado desde otro dispositivo o pestaña después de abrir este panel, así que no se ha ' +
    'subido nada. Ya se ha cargado esa versión y tus cambios se mantienen encima: revisa la lista y vuelve a publicar.';

  /** Pone un botón en espera: bloquea el doble envío y conserva su ancho.
   *  Devuelve { step(texto), done() }. */
  function busy(btn, label) {
    const html = btn.innerHTML;
    btn.style.minWidth = btn.offsetWidth + 'px';
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    const step = text => { btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${esc(text)}</span>`; };
    step(label);
    return {
      step,
      done() {
        btn.innerHTML = html;
        btn.disabled = false;
        btn.removeAttribute('aria-busy');
        btn.style.minWidth = '';
      },
    };
  }

  /* ── Avisos ──────────────────────────────────────────────────────── */
  let noticeTimer = 0;
  /** Los errores se quedan hasta que se cierran; lo demás se va solo. El mensaje es texto, no HTML. */
  function alert(msg, type = 'success', opts = {}) {
    const isError = type === 'error';
    clearTimeout(noticeTimer);
    $('notice-status').innerHTML = $('notice-alert').innerHTML = '';
    const region = $(isError ? 'notice-alert' : 'notice-status');
    region.innerHTML = `
      <div class="notice notice-${type}">${icon(isError ? 'alert' : 'check')}<p>${esc(msg)}</p>
        <button type="button" class="btn btn-quiet btn-icon" aria-label="Cerrar aviso">${icon('close')}</button></div>`;
    region.querySelector('button').addEventListener('click', () => { region.innerHTML = ''; });
    if (!isError && !opts.persistent) noticeTimer = setTimeout(() => { region.innerHTML = ''; }, 6000);
  }

  /* ── Diálogos ────────────────────────────────────────────────────── */
  /** <dialog> nativo: atrapa el foco, se cierra con Esc y lo devuelve a donde estaba. */
  function dialog({ title, text = '', field = null, accept = 'Aceptar', cancel = 'Cancelar', danger = false }) {
    return new Promise(resolve => {
      const el = document.createElement('dialog');
      el.className = 'dialog';
      el.setAttribute('aria-labelledby', 'dialog-title');
      el.innerHTML = `
        <form method="dialog">
          <h2 id="dialog-title">${esc(title)}</h2>
          ${text ? `<p class="dialog-text">${esc(text)}</p>` : ''}
          ${field ? `<div class="field"><label for="dialog-input">${esc(field.label)}</label>
            <input class="control" id="dialog-input" type="${field.type || 'text'}" value="${esc(field.value || '')}"
              placeholder="${esc(field.placeholder || '')}" autocomplete="off" autofocus /></div>` : ''}
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-cancel ${danger ? 'autofocus' : ''}>${esc(cancel)}</button>
            <button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" value="ok" ${!danger && !field ? 'autofocus' : ''}>${esc(accept)}</button>
          </div>
        </form>`;
      document.body.append(el);
      el.querySelector('[data-cancel]').addEventListener('click', () => el.close(''));
      el.addEventListener('close', () => {
        const ok = el.returnValue === 'ok';
        const value = field ? el.querySelector('#dialog-input').value.trim() : true;
        el.remove();
        resolve(ok ? value : (field ? null : false));
      });
      el.showModal();
      if (field) el.querySelector('#dialog-input').select();
    });
  }
  const confirm = opts => dialog(opts);                       // → true | false
  const prompt  = ({ label, value, type, placeholder, ...opts }) =>   // → texto | null
    dialog({ ...opts, field: { label, value, type, placeholder } });

  /* ── Acceso, menú y ajustes ──────────────────────────────────────── */
  const secretField = ({ id, label, hint = '', attrs = '' }) => `
    <div class="field">
      <label for="${id}">${label}</label>
      <div class="secret"><input type="password" id="${id}" class="control" data-secret ${attrs} /></div>
      ${hint ? `<p class="hint">${hint}</p>` : ''}
    </div>`;

  const hasDrafts = s => s.keys.some(k => {
    try { return JSON.parse(localStorage.getItem(k) || '[]').length > 0; } catch { return false; }
  });

  function buildShell() {
    document.body.insertAdjacentHTML('afterbegin', `
      <a class="skip-link" href="#admin-main" hidden>Saltar al contenido</a>

      <div class="lock" id="admin-lock">
        <div class="lock-card" data-lock-card>
          <h1>Administración</h1>
          <p class="lock-desc" data-lock-desc>Escribe la contraseña de administrador. Sirve para todas las secciones.</p>
          <form class="lock-form" id="admin-lock-form" autocomplete="off">
            ${secretField({ id: 'admin-password', label: 'Contraseña', attrs: 'autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="admin-error"' })}
            <p class="form-error" id="admin-error" aria-live="polite"></p>
            <button type="submit" class="btn btn-primary" id="admin-submit"><span>Entrar</span></button>
          </form>
          <a class="lock-back" href="${section.view}">Volver a la web</a>
        </div>
      </div>

      <header class="side" id="admin-side" hidden>
        <p class="side-brand"><b>RG</b><span>Administración</span></p>
        <nav class="side-nav" aria-label="Secciones">
          ${SECTIONS.map(s => `
            <a class="side-link" href="${s.page}" data-nav="${s.id}" ${s === section ? 'aria-current="page"' : ''}>
              ${icon(s.icon)}<span>${s.label}</span>
              <span class="dot" role="img" aria-label="Con cambios sin publicar" title="Con cambios sin publicar" ${hasDrafts(s) ? '' : 'hidden'}></span>
            </a>`).join('')}
        </nav>
        <div class="side-tools">
          <a class="side-link" href="${section.view}" title="Ver en la web">${icon('open')}<span class="side-label">Ver en la web</span></a>
          <button type="button" class="side-link" id="theme-toggle" title="Cambiar tema">
            <span class="theme-icon-sun">${icon('sun')}</span><span class="theme-icon-moon">${icon('moon')}</span><span class="side-label">Cambiar tema</span>
          </button>
          <button type="button" class="side-link" id="btn-settings" title="Ajustes">${icon('gear')}<span class="side-label">Ajustes</span></button>
          <button type="button" class="side-link" id="admin-logout" title="Cerrar sesión">${icon('out')}<span class="side-label">Cerrar sesión</span></button>
        </div>
      </header>`);

    document.body.insertAdjacentHTML('beforeend', `
      <div class="notices">
        <div id="notice-status" role="status"></div>
        <div id="notice-alert" role="alert"></div>
      </div>

      <dialog class="dialog settings" id="settings" aria-labelledby="settings-title">
        <div class="dialog-head">
          <h2 id="settings-title">Ajustes</h2>
          <button type="button" class="btn btn-quiet btn-icon" id="settings-close" aria-label="Cerrar ajustes">${icon('close')}</button>
        </div>
        <section aria-labelledby="settings-token">
          <h3 id="settings-token">Token de GitHub <span id="token-status"></span></h3>
          <p class="dialog-text">Es lo que permite publicar. Se guarda cifrado con tu contraseña y lo comparten todos los
            paneles y dispositivos. Cámbialo cuando caduque o lo revoques.</p>
          <form id="token-form" autocomplete="off">
            ${secretField({ id: 'f-github-token', label: 'Token nuevo', hint: 'Necesita permiso <code>contents:write</code> sobre el repositorio. Se comprueba antes de guardarlo.', attrs: 'placeholder="github_pat_…" autocomplete="off" required' })}
            <p class="form-error" id="token-msg" aria-live="polite"></p>
            <button type="submit" class="btn btn-outline" id="btn-save-token">Comprobar y guardar token</button>
          </form>
        </section>
        <section aria-labelledby="settings-pw">
          <h3 id="settings-pw">Contraseña de administrador</h3>
          <p class="dialog-text">Vuelve a cifrar el token y la clave de los posts privados. Se aplica a todos los paneles
            y dispositivos en cerca de un minuto, y cierra la sesión.</p>
          <form id="change-pw-form" autocomplete="off">
            ${secretField({ id: 'f-old-pw', label: 'Contraseña actual', attrs: 'autocomplete="current-password" required' })}
            ${secretField({ id: 'f-new-pw', label: 'Contraseña nueva', hint: 'Mínimo 12 caracteres.', attrs: 'autocomplete="new-password" minlength="12" required' })}
            ${secretField({ id: 'f-confirm-pw', label: 'Repite la contraseña nueva', attrs: 'autocomplete="new-password" required' })}
            <p class="form-error" id="change-pw-error" aria-live="polite"></p>
            <button type="submit" class="btn btn-outline" id="btn-change-pw">Cambiar contraseña</button>
          </form>
        </section>
      </dialog>`);

    const bar = $('publish-bar');
    bar.className = 'publish-bar';
    bar.dataset.state = 'loading';
    bar.innerHTML = `<span class="dot" aria-hidden="true"></span>
      <p class="publish-text" id="publish-text" role="status"><strong>Cargando…</strong></p>
      <button type="button" class="btn btn-primary" id="btn-publish" hidden>Publicar</button>`;
  }

  /* Mostrar u ocultar lo escrito en los campos de contraseña */
  function wireSecrets() {
    document.querySelectorAll('input[data-secret]').forEach(input => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-quiet btn-icon';
      const paint = () => {
        const shown = input.type === 'text';
        btn.innerHTML = icon(shown ? 'eyeOff' : 'eye');
        btn.setAttribute('aria-label', shown ? 'Ocultar' : 'Mostrar');
      };
      btn.addEventListener('click', () => { input.type = input.type === 'text' ? 'password' : 'text'; paint(); });
      input.form?.addEventListener('reset', () => { input.type = 'password'; paint(); });
      paint();
      input.after(btn);
    });
  }

  function paintToken() {
    const ok = adminAuth.hasToken();
    $('token-status').innerHTML = `<span class="badge ${ok ? 'badge-online' : 'badge-pending'}"><span class="dot"></span>${ok ? 'Configurado' : 'Sin configurar'}</span>`;
  }

  function openSettings() { paintToken(); $('settings').showModal(); }

  function wireSettings() {
    const dlg = $('settings');
    $('btn-settings').addEventListener('click', openSettings);
    $('settings-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => {
      $('token-form').reset(); $('change-pw-form').reset();
      $('token-msg').textContent = $('change-pw-error').textContent = '';
    });

    $('token-form').addEventListener('submit', async e => {
      e.preventDefault();
      const token = $('f-github-token').value.trim();
      const say = (text, ok = false) => { $('token-msg').textContent = text; $('token-msg').classList.toggle('is-ok', ok); };
      if (!/^(ghp_|github_pat_)/.test(token)) { say('El token debe empezar por ghp_ o github_pat_.'); return; }
      say('');
      const wait = busy($('btn-save-token'), 'Comprobando…');
      try {
        await adminAuth.replaceToken(token);
        $('token-form').reset();
        paintToken();
        say('Token guardado. Estará en todos los dispositivos en cerca de un minuto.', true);
      } catch (err) { say(err.message); }
      finally { wait.done(); }
    });

    $('change-pw-form').addEventListener('submit', async e => {
      e.preventDefault();
      const errEl = $('change-pw-error');
      const oldPw = $('f-old-pw').value, newPw = $('f-new-pw').value;
      errEl.textContent = '';
      if (newPw !== $('f-confirm-pw').value) { errEl.textContent = 'Las contraseñas nuevas no coinciden.'; return; }
      if (newPw.length < 12)                 { errEl.textContent = 'La contraseña nueva debe tener al menos 12 caracteres.'; return; }
      if (newPw === oldPw)                   { errEl.textContent = 'La contraseña nueva debe ser distinta de la actual.'; return; }
      /* Al terminar se cierra la sesión: lo que haya a medio escribir se perdería */
      if (!await confirmDiscard()) return;
      const wait = busy($('btn-change-pw'), 'Cifrando y publicando…');
      try {
        await adminAuth.changePassword(oldPw, newPw);
        endSession();
      } catch (err) {
        console.error(err);
        errEl.textContent = err.message;
        wait.done();
      }
    });
  }

  function endSession() {
    leaving = true;
    adminAuth.logout();
    location.reload();
  }

  /** Conecta el acceso. onUnlock se llama con el panel ya visible. */
  function start(onUnlock) {
    const lock = $('admin-lock');
    let unlocked = false;
    /* Con sesión guardada no se enseña el formulario mientras se comprueba */
    lock.hidden = adminAuth.isLoggedIn();
    adminAuth.initLockScreen(() => {
      unlocked = true;
      lock.hidden = true;
      $('admin-side').hidden = false;
      $('admin-main').hidden = false;
      document.querySelector('.skip-link').hidden = false;
      document.body.classList.add('is-unlocked');
      document.querySelector('.side-link[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
      Promise.resolve(onUnlock()).catch(err => {
        console.error(err);
        alert(`No se pudo cargar el panel: ${err.message}`, 'error');
      });
    }).then(() => {
      if (unlocked) return;
      lock.hidden = false;
      lock.querySelector('input')?.focus();
    });
  }

  /* ── Lista ───────────────────────────────────────────────────────── */
  const STATUS = {
    published: ['badge-online',  'En línea',             'Igual que lo publicado'],
    modified:  ['badge-pending', 'Cambios sin publicar', 'Lo publicado es una versión anterior'],
    new:       ['badge-pending', 'Sin publicar',         'Solo existe en este navegador'],
  };
  const badge = (text, iconName) => `<span class="badge">${iconName ? icon(iconName) : ''}${esc(text)}</span>`;
  const statusBadge = status => {
    const [cls, text, title] = STATUS[status];
    return `<span class="badge ${cls}" title="${title}"><span class="dot"></span>${text}</span>`;
  };

  /** Fila de una lista. `thumb` y `badges` son HTML ya escapado; el resto, texto.
   *  actions: [{ act | href, icon, label, danger }] */
  function row({ id, title, meta, thumb, badges = '', actions = [] }) {
    return `
      <div class="row" data-id="${esc(id)}">
        <span class="row-thumb" aria-hidden="true">${thumb}</span>
        <div>
          <h2 class="row-title">${esc(title)}</h2>
          <p class="row-meta">${esc(meta)}</p>
        </div>
        <div class="row-badges">${badges}</div>
        <div class="row-actions">
          <button type="button" class="btn btn-quiet row-edit" data-act="edit" aria-label="Editar ${esc(title)}">Editar</button>
          ${actions.map(a => {
            const attrs = `class="btn btn-quiet btn-icon${a.danger ? ' is-danger' : ''}" title="${esc(a.label)}" aria-label="${esc(a.label)}: ${esc(title)}"`;
            return a.href
              ? `<a ${attrs} href="${esc(a.href)}" target="_blank" rel="noopener">${icon(a.icon)}</a>`
              : `<button type="button" ${attrs} data-act="${a.act}">${icon(a.icon)}</button>`;
          }).join('')}
        </div>
      </div>`;
  }
  const thumbImg = src => `<img src="${esc(src)}" alt="" loading="lazy" width="48" height="48" />`;
  const empty = (title, text) => `<div class="empty"><strong>${esc(title)}</strong>${esc(text)}</div>`;

  /** Un solo manejador para todos los botones de la lista: { edit(id), delete(id)… } */
  function onRowAction(list, handlers) {
    list.addEventListener('click', e => {
      const btn = e.target.closest('[data-act]');
      const id  = btn?.closest('[data-id]')?.dataset.id;
      if (id !== undefined) handlers[btn.dataset.act]?.(id, btn);
    });
  }

  /* ── Barra de publicación ────────────────────────────────────────── */
  let pendingTotal = 0;
  /** extra: { count, title, text } para avisos propios de una sección. */
  function setPending({ added = 0, modified = 0, removed = 0, extra = null }) {
    const changes = added + modified + removed;
    pendingTotal = changes + (extra?.count || 0);
    const bar = $('publish-bar');
    bar.dataset.state = pendingTotal ? 'pending' : 'clean';
    $('btn-publish').hidden = !pendingTotal;

    const lines = [];
    if (changes) {
      const parts = [];
      if (added)    parts.push(plural(added, 'nuevo'));
      if (modified) parts.push(plural(modified, 'modificado'));
      if (removed)  parts.push(plural(removed, 'borrado'));
      lines.push(`<strong>${plural(changes, 'cambio')} sin publicar</strong>`,
        `<span>${parts.join(', ')}. Solo en este navegador hasta que publiques.</span>`);
    } else {
      lines.push(`<strong>${pendingTotal ? esc(extra.title) : 'Todo publicado'}</strong>`);
    }
    if (extra?.count) lines.push(`<span>${esc(extra.text)}</span>`);
    $('publish-text').innerHTML = lines.join('');

    const dot = document.querySelector(`[data-nav="${section.id}"] .dot`);
    if (dot) dot.hidden = !changes;
  }

  /** run({ token, step }) sube los datos; aquí va lo común: token, espera y errores. */
  function onPublish(run) {
    $('btn-publish').addEventListener('click', async () => {
      const wait = busy($('btn-publish'), 'Preparando…');
      try {
        const token = await adminAuth.getToken();
        if (!token) { openSettings(); $('token-msg').textContent = 'Configura el token para poder publicar.'; return; }
        await run({ token, step: wait.step });
      } catch (err) {
        console.error(err);
        alert(`Error al publicar: ${err.message}`, 'error');
      } finally { wait.done(); }
    });
  }

  /* ── Exportación manual del JSON ─────────────────────────────────── */
  function onExport(file, generate) {
    const area = $('export-area'), copy = $('btn-copy-export');
    $('btn-export').addEventListener('click', async () => {
      const { content, warning } = await generate();
      area.value = content;
      area.hidden = copy.hidden = false;
      if (warning) alert('JSON generado, pero ' + warning, 'error');
      else alert(`JSON generado. Cópialo y sustituye el contenido de ${file}.`);
    });
    copy.addEventListener('click', () => {
      navigator.clipboard.writeText(area.value)
        .then(() => alert('Copiado al portapapeles.'))
        .catch(() => { area.select(); document.execCommand('copy'); alert('Copiado al portapapeles.'); });
    });
  }

  /* ── Campo de etiquetas ──────────────────────────────────────────── */
  function tagField(box, onChange = () => {}) {
    const input = box.querySelector('input');
    let tags = [];
    function render() {
      box.querySelectorAll('.tag').forEach(el => el.remove());
      input.insertAdjacentHTML('beforebegin', tags.map((t, i) =>
        `<span class="tag">${esc(t)}<button type="button" data-i="${i}" aria-label="Quitar ${esc(t)}">${icon('close')}</button></span>`).join(''));
      onChange();
    }
    function add() {
      const t = input.value.trim().replace(/,+$/, '');
      input.value = '';
      if (t && !tags.includes(t)) tags.push(t);
      render();
    }
    box.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (btn) { tags.splice(+btn.dataset.i, 1); render(); }
      input.focus();
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); }
      else if (e.key === 'Backspace' && !input.value && tags.length) { tags.pop(); render(); }
    });
    input.addEventListener('blur', () => { if (input.value) add(); });
    return { get: () => [...tags], set(list) { tags = [...(list || [])]; render(); } };
  }

  /* ── Editor ──────────────────────────────────────────────────────── */
  let editor  = null;    // el del panel actual
  let leaving = false;   // salida ya confirmada: no volver a preguntar

  const confirmDiscard = async () => !editor?.isDirty() || confirm({
    title: '¿Descartar los cambios?',
    text: 'Lo que has escrito desde la última vez que guardaste se perderá.',
    accept: 'Descartar', cancel: 'Seguir editando', danger: true,
  });

  /**
   * Convierte #view-edit en el editor del panel.
   *   save()        guarda el borrador → true si se guardó
   *   reset()       deja el formulario vacío
   *   state()       lista de valores que no están en campos del formulario (etiquetas, imágenes…)
   *   beforeSave()  opcional, antes de validar
   *   actions       opcional: [{ label, onClick }] extra en la barra
   */
  function createEditor({ save, reset, state = () => [], beforeSave, actions = [] }) {
    const form = $('view-edit'), list = $('view-list'), body = form.querySelector('.editor-body');
    form.noValidate = true;     // se valida en runSave, después de beforeSave
    form.insertAdjacentHTML('afterbegin', `
      <div class="editor-bar">
        <button type="button" class="btn btn-quiet editor-back" id="btn-back">${icon('back')}Volver</button>
        <div class="editor-id">
          <h2 id="edit-title" tabindex="-1"></h2>
          <p class="editor-status" id="edit-status" role="status"></p>
        </div>
        ${actions.map((a, i) => `<button type="button" class="btn btn-quiet" data-extra="${i}">${esc(a.label)}</button>`).join('')}
        <button type="button" class="btn btn-outline" id="btn-save-publish" aria-label="Guardar y publicar"><span class="only-wide">Guardar y publicar</span><span class="only-narrow">Publicar</span></button>
        <button type="submit" class="btn btn-primary" id="btn-save">Guardar</button>
      </div>`);

    let isOpen = false, isSaving = false, ownBack = false;
    let baseline = [], origin = null, listScroll = 0;

    /* Lista plana de valores. Comparar con === las imágenes en base64 sale gratis:
       mientras no cambien, son la misma cadena en memoria. */
    const snapshot = () => [
      ...[...form.elements].filter(el => el.matches('input:not([type="file"]), textarea, select'))
        .map(el => (el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value),
      ...state(),
    ];
    const isDirty = () => {
      if (!isOpen) return false;
      const now = snapshot();
      return now.length !== baseline.length || now.some((v, i) => v !== baseline[i]);
    };

    let raf = 0;
    function refresh() {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const dirty = isDirty(), el = $('edit-status'), text = dirty ? 'Cambios sin guardar' : 'Sin cambios';
        if (el.textContent.trim() === text) return;    // no repetir el aviso al lector de pantalla
        el.classList.toggle('is-dirty', dirty);
        el.innerHTML = dirty ? `<span class="dot"></span>${text}` : text;
      });
    }
    form.addEventListener('input', refresh);
    form.addEventListener('change', refresh);

    /** Abre el editor con el formulario ya relleno. */
    function open({ title, focus }) {
      origin = document.activeElement;
      listScroll = window.scrollY;
      list.hidden = true;
      form.hidden = false;
      document.body.classList.add('is-editing');
      $('edit-title').textContent = title;
      isOpen = true;
      baseline = snapshot();
      refresh();
      /* El editor parece otra página: «atrás» debe volver a la lista, no salir del panel */
      history.pushState({ adminEditor: true }, '');
      window.scrollTo({ top: 0, behavior: 'instant' });
      (focus || $('edit-title')).focus({ preventScroll: true });
    }

    function close({ saved = false } = {}) {
      if (!isOpen) return;
      isOpen = false;
      form.hidden = true;
      list.hidden = false;
      document.body.classList.remove('is-editing');
      reset();
      if (history.state?.adminEditor) { ownBack = true; history.back(); }
      /* Al guardar, arriba: ahí está lo pendiente de publicar. Al volver, donde se estaba. */
      window.scrollTo({ top: saved ? 0 : listScroll, behavior: 'instant' });
      const target = !saved && origin?.isConnected ? origin : list.querySelector('h1');
      target.focus({ preventScroll: true });
    }

    async function requestClose() { if (!isSaving && await confirmDiscard()) close(); }

    async function runSave() {
      if (isSaving) return false;
      /* Con Ctrl+S o Intro el campo activo no pierde el foco, y las etiquetas a medio escribir se añaden al perderlo */
      const active = document.activeElement;
      if (body.contains(active)) { active.blur(); active.focus({ preventScroll: true }); }
      beforeSave?.();
      if (!form.reportValidity()) return false;
      isSaving = true;
      const wait = busy($('btn-save'), 'Guardando…');
      $('btn-save-publish').disabled = true;
      body.inert = true;          // lo que se escriba mientras se cifra no se guardaría
      let ok = false;
      try { ok = await save(); }
      finally {
        isSaving = false;
        body.inert = false;
        $('btn-save-publish').disabled = false;
        wait.done();
      }
      if (ok) close({ saved: true });
      return ok;
    }

    form.addEventListener('submit', e => { e.preventDefault(); runSave(); });
    $('btn-back').addEventListener('click', requestClose);
    form.querySelectorAll('[data-extra]').forEach(btn =>
      btn.addEventListener('click', () => actions[+btn.dataset.extra].onClick()));

    $('btn-save-publish').addEventListener('click', async () => {
      if (!await runSave() || !pendingTotal) return;
      if (pendingTotal > 1 && !await confirm({
        title: `¿Publicar ${pendingTotal} cambios?`,
        text: `Se ha guardado. En ${section.label} hay más cambios sin publicar y se suben todos a la vez.`,
        accept: 'Publicar todo', cancel: 'Ahora no',
      })) return;
      $('btn-publish').click();
    });

    document.addEventListener('keydown', e => {
      if (!isOpen || document.querySelector('dialog[open]')) return;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === 'KeyS') { e.preventDefault(); runSave(); }
    });

    window.addEventListener('popstate', () => {
      if (ownBack) { ownBack = false; return; }
      if (!isOpen) return;
      if (!isDirty() && !isSaving) { close(); return; }
      history.pushState({ adminEditor: true }, '');    // seguir en el editor hasta que se decida
      if (!document.querySelector('dialog[open]')) requestClose();
    });

    window.addEventListener('beforeunload', e => {
      if (!leaving && isDirty()) { e.preventDefault(); e.returnValue = ''; }
    });

    new ResizeObserver(([entry]) => {
      const h = entry.target.offsetHeight;
      if (h) document.documentElement.style.setProperty('--editor-bar-h', h + 'px');
    }).observe(form.querySelector('.editor-bar'));

    history.scrollRestoration = 'manual';    // la posición la decide close()
    /* Una recarga con el editor abierto deja su marca en el historial */
    if (history.state?.adminEditor) history.replaceState(null, '');

    editor = { open, isDirty, refresh };
    return editor;
  }

  /* ── Arranque ────────────────────────────────────────────────────── */
  buildShell();
  wireSecrets();
  wireSettings();
  /* main.js convierte los enlaces a #ancla en desplazamiento; aquí además hay que mover el foco */
  document.querySelector('.skip-link').addEventListener('click', () => $('admin-main').focus());
  $('admin-logout').addEventListener('click', async () => { if (await confirmDiscard()) endSession(); });

  return {
    esc, plural, fmtDate, icon, busy, alert, confirm, prompt, isQuotaError, PUBLISHED_MSG, CONFLICT_MSG,
    badge, statusBadge, row, thumbImg, empty, onRowAction,
    setPending, onPublish, onExport, tagField, createEditor, start,
  };
})();
