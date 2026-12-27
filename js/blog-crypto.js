/* =====================================================================
   blog-crypto.js — Cifrado AES-256-GCM + PBKDF2
   Web Crypto API nativa, sin dependencias externas.

   API pública (window.blogCrypto):
     encrypt(plaintext, password) → { encryptedBody, iv, salt }
     decrypt(encryptedBody, iv, salt, password) → plaintext
     sealMeta(post, password)    → post con fecha, etiquetas, emoji e imágenes cifrados
     decryptMeta(post, password) → { date, tags, emoji, images }
     hasPlainMeta(post)          → ¿post privado con esos datos aún en claro?
   ===================================================================== */

const blogCrypto = (() => {

  /* ── Helpers base64 ─────────────────────────────────────────────── */
  /* Por trozos: con imágenes incrustadas, pasar todos los bytes de golpe desborda la pila */
  const toB64 = buf => {
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  };
  const fromB64 = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

  /* ── Derivar clave AES-GCM desde contraseña (PBKDF2) ───────────── */
  async function deriveKey(password, salt) {
    const raw = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
      raw,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /* ── Cifrar ─────────────────────────────────────────────────────── */
  async function encrypt(plaintext, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv   = crypto.getRandomValues(new Uint8Array(12));
    const key  = await deriveKey(password, salt);
    const buf  = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(plaintext)
    );
    return {
      encryptedBody: toB64(buf),
      iv:   toB64(iv),
      salt: toB64(salt)
    };
  }

  /* ── Descifrar ──────────────────────────────────────────────────── */
  async function decrypt(encryptedBody, iv, salt, password) {
    const saltBuf   = fromB64(salt);
    const ivBuf     = fromB64(iv);
    const cipherBuf = fromB64(encryptedBody);
    const key = await deriveKey(password, saltBuf);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: ivBuf },
      key,
      cipherBuf
    );
    return new TextDecoder().decode(plain);
  }

  /* ── Metadatos de posts privados ────────────────────────────────── */
  const META_FIELDS = ['date', 'tags', 'emoji', 'images'];

  function hasPlainMeta(post) {
    return post.public === false && !!post.encryptedTitle && META_FIELDS.some(k => k in post);
  }

  async function sealMeta(post, password) {
    const { date, tags = [], emoji, images = [], ...rest } = post;
    const e = await encrypt(JSON.stringify({ date, tags, emoji, images }), password);
    return { ...rest, encryptedMeta: e.encryptedBody, metaIv: e.iv, metaSalt: e.salt };
  }

  /** Posts publicados antes de cifrar los metadatos: {} (siguen en claro en el propio post) */
  async function decryptMeta(post, password) {
    if (!post.encryptedMeta) return {};
    return JSON.parse(await decrypt(post.encryptedMeta, post.metaIv, post.metaSalt, password));
  }

  /* ── SHA-256 (para validar contraseña) ──────────────────────────── */
  async function sha256(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  return { encrypt, decrypt, sealMeta, decryptMeta, hasPlainMeta, sha256, toB64, fromB64 };
})();

window.blogCrypto = blogCrypto;
