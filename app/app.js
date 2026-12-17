/* Casi Pero No · versión de prueba. Todo se guarda en el móvil (localStorage). */
(() => {
  const CLAVE = "casiperono.v1";
  const HORAS_PAUSA = 72;
  const TIPOS = [
    ["ropa", "👕", "Ropa"], ["tech", "🎧", "Tecnología"], ["casa", "🛋️", "Casa"],
    ["capricho", "🍫", "Capricho"], ["online", "📦", "Pedido online"], ["otro", "✨", "Otro"],
  ];
  const FRASES_HOLA = [
    "¿Te está tentando algo? Apúntalo antes de comprarlo.",
    "Yo de ti, me lo pensaba. Pero apúntalo primero.",
    "Antes de pasar por caja, pasa por aquí.",
  ];
  const FRASES_FORM = ["¿Seguro que lo necesitas?", "Mmm… ¿de verdad?", "¿Lo usarías más de 3 veces?", "¿Y si esperas un poco?"];
  const FRASES_AHORRO = [
    "Eso es. Tu yo del futuro te lo agradece.", "Otro que no. Bien jugado.",
    "Ni lo vas a echar de menos. Ya verás.", "Dinero que se queda en casa. 💚",
  ];
  const FRASES_PAUSA = ["Bien. En 72 horas lo vemos con calma.", "Lo dejamos reposar. Si sigue importando, ya hablamos."];

  const $ = (id) => document.getElementById(id);
  const euros = (n) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const tipo = (k) => TIPOS.find((t) => t[0] === k) || TIPOS[TIPOS.length - 1];
  const azar = (a) => a[Math.floor(Math.random() * a.length)];
  const DIA = 86400000;

  let datos = cargar();
  let tipoSel = "otro";
  let ultimoBorrado = null;

  function cargar() {
    try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d && Array.isArray(d.items)) return d; } catch (e) {}
    return { items: [], creado: Date.now() };
  }
  function guardar() { localStorage.setItem(CLAVE, JSON.stringify(datos)); }

  function fechaCorta(ts) {
    const d = new Date(ts), hoy = new Date();
    const dias = Math.floor((new Date(hoy.toDateString()) - new Date(d.toDateString())) / DIA);
    if (dias === 0) return "hoy";
    if (dias === 1) return "ayer";
    if (dias < 7) return `hace ${dias} días`;
    return d.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  }

  function equivalencia(total) {
    if (total < 6) return "";
    if (total < 40) return `☕ Eso son unos ${Math.round(total / 2)} cafés.`;
    if (total < 150) return `🍕 Eso son unas ${Math.round(total / 25)} cenas fuera.`;
    if (total < 400) return `🎟️ Eso es un finde fuera o ${Math.round(total / 45)} conciertos.`;
    return `✈️ Eso es un viaje. En serio.`;
  }

  function racha() {
    const items = datos.items;
    if (!items.length) return 0;
    const caidas = items.filter((i) => i.estado === "comprado").map((i) => i.decidido || i.creado);
    const desde = caidas.length ? Math.max(...caidas) : Math.min(...items.map((i) => i.creado));
    return Math.max(1, Math.floor((Date.now() - desde) / DIA) + (caidas.length ? 0 : 1));
  }

  function pintar() {
    const ahorrados = datos.items.filter((i) => i.estado === "ahorrado");
    const total = ahorrados.reduce((s, i) => s + i.precio, 0);
    const ahora = new Date();
    const mes = ahorrados.filter((i) => { const d = new Date(i.decidido || i.creado); return d.getMonth() === ahora.getMonth() && d.getFullYear() === ahora.getFullYear(); })
      .reduce((s, i) => s + i.precio, 0);

    $("total").textContent = euros(total);
    $("sub").textContent = ahorrados.length ? `en ${ahorrados.length} ${ahorrados.length === 1 ? "cosa que casi compraste" : "cosas que casi compraste"}.` : 'Apunta tu primer "casi".';
    $("mes").textContent = euros(mes);
    $("mesNombre").textContent = "en " + ahora.toLocaleDateString("es-ES", { month: "long" });
    $("racha").textContent = racha();
    const eq = equivalencia(total);
    $("equiv").hidden = !eq; $("equiv").textContent = eq;
    $("compartir").hidden = total <= 0;

    // En pausa
    const pausa = datos.items.filter((i) => i.estado === "pausa").sort((a, b) => a.creado - b.creado);
    $("zonaPausa").hidden = !pausa.length;
    $("listaPausa").innerHTML = "";
    pausa.forEach((i) => {
      const quedan = i.creado + HORAS_PAUSA * 3600000 - Date.now();
      const listo = quedan <= 0;
      const h = Math.ceil(quedan / 3600000);
      const el = fila(i, listo ? "¿Todavía lo quieres?" : `Quedan ${h >= 24 ? Math.ceil(h / 24) + " días" : h + " h"} · apuntado ${fechaCorta(i.creado)}`);
      el.classList.add("pausa");
      const acc = document.createElement("div"); acc.className = "acciones";
      acc.innerHTML = `<button class="b-si" data-a="ya-no">Ya no lo quiero 💪</button><button class="b-no" data-a="compre">Lo compré</button>`;
      acc.querySelector('[data-a="ya-no"]').onclick = () => decidir(i.id, "ahorrado");
      acc.querySelector('[data-a="compre"]').onclick = () => decidir(i.id, "comprado");
      el.appendChild(acc);
      $("listaPausa").appendChild(el);
    });

    // Historial
    const resto = datos.items.filter((i) => i.estado !== "pausa").sort((a, b) => (b.decidido || b.creado) - (a.decidido || a.creado));
    $("cuenta").textContent = resto.length ? resto.length : "";
    const lista = $("lista"); lista.innerHTML = "";
    if (!resto.length) {
      lista.innerHTML = `<div class="vacio">Aquí irá todo lo que <b>casi</b> compras.<br>Pulsa el botón de abajo la próxima vez que algo te tiente.</div>`;
    }
    resto.forEach((i) => {
      const el = fila(i, (i.estado === "comprado" ? "Al final lo compré · " : "No lo compré · ") + fechaCorta(i.decidido || i.creado));
      el.classList.add(i.estado);
      lista.appendChild(el);
    });
  }

  function fila(i, meta) {
    const el = document.createElement("div"); el.className = "item";
    el.innerHTML = `<div class="emoji"></div><div class="txt"><div class="nombre"></div><div class="meta"></div></div><div class="precio"></div><button class="borrar" aria-label="Borrar">×</button>`;
    el.querySelector(".emoji").textContent = tipo(i.tipo)[1];
    el.querySelector(".nombre").textContent = i.nombre;
    el.querySelector(".meta").textContent = meta;
    el.querySelector(".precio").textContent = euros(i.precio);
    el.querySelector(".borrar").onclick = () => borrar(i.id);
    return el;
  }

  function decidir(id, estado) {
    const i = datos.items.find((x) => x.id === id); if (!i) return;
    i.estado = estado; i.decidido = Date.now(); guardar(); pintar();
    if (estado === "ahorrado") { decir(azar(FRASES_AHORRO)); confeti(); toast(`+${euros(i.precio)} sin gastar`); }
    else { decir("Pasa. Lo importante es que lo pensaste."); toast("Apuntado como comprado"); }
  }

  function borrar(id) {
    const idx = datos.items.findIndex((x) => x.id === id); if (idx < 0) return;
    ultimoBorrado = { item: datos.items[idx], idx };
    datos.items.splice(idx, 1); guardar(); pintar();
    toast("Borrado", () => { datos.items.splice(ultimoBorrado.idx, 0, ultimoBorrado.item); guardar(); pintar(); });
  }

  // ---- Bocadillo de Bolsi ----
  function decir(t) { $("bocadillo").textContent = t; }

  // ---- Toast ----
  let tt;
  function toast(txt, deshacer) {
    $("toastTxt").textContent = txt;
    const b = $("toastBtn"); b.hidden = !deshacer; b.onclick = () => { deshacer && deshacer(); $("toast").classList.remove("ver"); };
    $("toast").classList.add("ver"); clearTimeout(tt);
    tt = setTimeout(() => $("toast").classList.remove("ver"), deshacer ? 4500 : 2200);
  }

  function confeti() {
    const r = $("total").getBoundingClientRect();
    ["💚", "💸", "✨", "💪", "💚"].forEach((e, k) => {
      const s = document.createElement("span"); s.className = "confeti"; s.textContent = e;
      s.style.left = r.left + 20 + k * 45 + "px"; s.style.top = r.top + 30 + "px"; s.style.animationDelay = k * 60 + "ms";
      document.body.appendChild(s); setTimeout(() => s.remove(), 1400);
    });
  }

  // ---- Formulario ----
  function abrir() {
    $("nombre").value = ""; $("precio").value = ""; $("error").textContent = ""; tipoSel = "otro"; chips();
    $("velo").classList.add("abierto"); $("hoja").classList.add("abierta");
    decir(azar(FRASES_FORM));
    setTimeout(() => $("nombre").focus(), 250);
  }
  function cerrar() { $("velo").classList.remove("abierto"); $("hoja").classList.remove("abierta"); document.activeElement && document.activeElement.blur(); }
  function chips() {
    const c = $("chips"); c.innerHTML = "";
    TIPOS.forEach(([k, e, n]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip" + (k === tipoSel ? " sel" : "");
      b.textContent = `${e} ${n}`; b.onclick = () => { tipoSel = k; chips(); }; c.appendChild(b);
    });
  }
  function leer() {
    const nombre = $("nombre").value.trim();
    const precio = parseFloat($("precio").value.replace(/\s|€/g, "").replace(",", "."));
    if (!nombre) { $("error").textContent = "Dime qué es."; $("nombre").focus(); return null; }
    if (!(precio > 0) || precio > 100000) { $("error").textContent = "Pon cuánto cuesta (por ejemplo 39,99)."; $("precio").focus(); return null; }
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nombre, precio: Math.round(precio * 100) / 100, tipo: tipoSel, creado: Date.now() };
  }
  $("noCompro").onclick = () => {
    const i = leer(); if (!i) return;
    i.estado = "ahorrado"; i.decidido = Date.now(); datos.items.push(i); guardar(); cerrar(); pintar();
    decir(azar(FRASES_AHORRO)); confeti(); toast(`+${euros(i.precio)} sin gastar`);
  };
  $("pausar").onclick = () => {
    const i = leer(); if (!i) return;
    i.estado = "pausa"; datos.items.push(i); guardar(); cerrar(); pintar();
    decir(azar(FRASES_PAUSA)); toast("En pausa 72 horas ⏳");
  };
  $("hoja").onsubmit = (e) => { e.preventDefault(); $("noCompro").click(); };
  $("nombre").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("precio").focus(); } });
  $("abrir").onclick = abrir;
  ["nombre", "precio"].forEach((k) => $(k).addEventListener("input", () => { $("error").textContent = ""; }));
  $("velo").onclick = cerrar;

  // ---- Tarjeta para compartir ----
  const bolsiImg = new Image(); bolsiImg.src = "icono-512.png";
  async function tarjeta() {
    const ahorrados = datos.items.filter((i) => i.estado === "ahorrado");
    const ahora = new Date();
    let delMes = ahorrados.filter((i) => { const d = new Date(i.decidido || i.creado); return d.getMonth() === ahora.getMonth() && d.getFullYear() === ahora.getFullYear(); });
    let titulo = "Este mes casi me gasto";
    if (!delMes.length) { delMes = ahorrados; titulo = "Casi me gasto"; }
    const total = delMes.reduce((s, i) => s + i.precio, 0);
    const top = [...delMes].sort((a, b) => b.precio - a.precio).slice(0, 4);

    const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    const F = (p, s) => `${p} ${s}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    const centro = (t, y, f, col) => { g.font = f; g.fillStyle = col; const w = g.measureText(t).width; g.fillText(t, (W - w) / 2, y); return w; };
    g.fillStyle = "#fefce8"; g.fillRect(0, 0, W, H);

    centro(titulo, 500, F(900, 84), "#1c1917");
    let tam = 230; const tTot = euros(total);
    g.font = F(900, tam); while (g.measureText(tTot).width > 940) { tam -= 10; g.font = F(900, tam); }
    const wTot = centro(tTot, 750, F(900, tam), "#14532d");
    g.strokeStyle = "#dc2626"; g.lineWidth = 22; g.lineCap = "round";
    g.beginPath(); g.moveTo((W - wTot) / 2 - 10, 750 - tam * 0.33); g.lineTo((W + wTot) / 2 + 10, 750 - tam * 0.33); g.stroke();
    g.font = F(900, 120); const wp = g.measureText("pero no.").width;
    g.fillStyle = "#bef264"; rr(g, (W - wp) / 2 - 50, 830, wp + 100, 170, 60); g.fill();
    centro("pero no.", 955, F(900, 120), "#14532d");

    let y = 1110;
    top.forEach((i) => {
      g.fillStyle = "#ffffff"; rr(g, 110, y, 860, 120, 34); g.fill();
      g.font = F(900, 56); const p = euros(i.precio), pw = g.measureText(p).width;
      g.font = F(700, 52); g.fillStyle = "#1c1917";
      let n = `${tipo(i.tipo)[1]}  ${i.nombre}`; while (g.measureText(n).width > 740 - pw && n.length > 4) n = n.slice(0, -2) + "…";
      g.fillText(n, 150, y + 78);
      g.font = F(900, 56);
      g.fillText(p, 930 - pw, y + 80);
      g.strokeStyle = "#dc2626"; g.lineWidth = 8; g.beginPath(); g.moveTo(924 - pw, y + 60); g.lineTo(936, y + 60); g.stroke();
      y += 140;
    });

    if (bolsiImg.complete && bolsiImg.naturalWidth) g.drawImage(bolsiImg, 300, 1650, 96, 96);
    g.font = F(900, 58); g.fillStyle = "#14532d"; g.fillText("Casi Pero No", 416, 1718);
    centro("Apunta lo que casi compras.", 1820, F(700, 42), "#57534e");

    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    const archivo = new File([blob], "casi-pero-no.png", { type: "image/png" });
    const texto = `${titulo} ${tTot}… pero no. 💚 #CasiPeroNo`;
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], text: texto }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "casi-pero-no.png"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("Imagen guardada. ¡Súbela a tus stories!");
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  $("compartir").onclick = tarjeta;

  // ---- Instalar ----
  let aviso = null;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); aviso = e; $("instalar").hidden = false; });
  $("instalar").onclick = async () => { if (!aviso) return; aviso.prompt(); await aviso.userChoice; aviso = null; $("instalar").hidden = true; };
  const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const instalada = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (esIOS && !instalada && !localStorage.getItem("casiperono.iostip")) {
    $("iosTip").style.display = "block";
    $("iosTip").onclick = () => { $("iosTip").style.display = "none"; localStorage.setItem("casiperono.iostip", "1"); };
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

  decir(datos.items.length ? azar(FRASES_HOLA) : FRASES_HOLA[0]);
  pintar();
  setInterval(pintar, 60000);
})();
