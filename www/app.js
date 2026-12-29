(function () {
  var K = 'dias-snorlax-v1';
  var DIAS = ['L','M','X','J','V','S','D'];
  var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var AJ = { mas: 'Mascota', avi: 'Recordatorios', cop: 'Copia de seguridad' };
  var SEED = [
    { id: 'h-gym', nombre: 'Ir al gym', hora: '17:00', dias: [0,1,2,3,4], nota: 'Entrenar o cardio ligero' },
    { id: 'h-agua', nombre: 'Tomar 2L de agua', hora: '14:00', dias: [0,1,2,3,4,5,6], nota: '' },
    { id: 'h-leer', nombre: 'Leer o estudiar 20 min', hora: '20:00', dias: [0,1,2,3,4,5,6], nota: '' },
    { id: 'h-dormir', nombre: 'Dormir antes de medianoche', hora: '23:15', dias: [0,1,2,3,4,5,6], nota: '' }
  ];

  var $ = function (id) { return document.getElementById(id); };
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function hoy() { return ymd(new Date()); }
  function dow(f) { var p = f.split('-'); return (new Date(+p[0], +p[1] - 1, +p[2]).getDay() + 6) % 7; }
  function addDias(f, n) { var p = f.split('-'); return ymd(new Date(+p[0], +p[1] - 1, +p[2] + n)); }
  function larga(f) { return +f.slice(8) + ' de ' + MESES[+f.slice(5, 7) - 1]; }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function cargar() {
    var d = null; try { d = JSON.parse(localStorage.getItem(K)); } catch (e) {}
    if (!d || typeof d !== 'object') d = {};
    if (!Array.isArray(d.habitos)) d.habitos = JSON.parse(JSON.stringify(SEED));
    d.log = d.log && typeof d.log === 'object' ? d.log : {};
    d.notas = d.notas && typeof d.notas === 'object' ? d.notas : {};
    d.avisos = d.avisos !== false;
    d.shiny = !!d.shiny;
    return d;
  }

  var S = cargar(), tab = 'hoy', aj = null, edId = null, selDia = hoy(), fHoy = 'all', cola = Promise.resolve();
  function badKey(k) { return k === '__proto__' || k === 'constructor' || k === 'prototype'; }
  function guardar() { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) { aviso('No se pudo guardar (almacenamiento lleno).'); } }
  function cambio() { guardar(); pintar(); programar(); }
  function img(n) { return 's/' + (S.shiny ? 'shiny_' : '') + n + '.gif'; }

  function habsDe(f) {
    var wd = dow(f);
    return S.habitos.filter(function (h) { return !h.dias || !h.dias.length || h.dias.indexOf(wd) >= 0; });
  }
  function isOk(f, hid) { return !!(S.log[f] && S.log[f][hid]); }
  function toggle(f, hid) {
    if (badKey(f) || badKey(hid)) return;
    S.log[f] = S.log[f] || {};
    if (S.log[f][hid]) delete S.log[f][hid]; else S.log[f][hid] = 1;
    try { if (S.log[f][hid] && navigator.vibrate) navigator.vibrate(35); } catch (e) {}
    guardar(); pintar();
  }

  function rachaHab(h) {
    var cur = 0, f = hoy();
    for (var i = 0; i < 365; i++) {
      var wd = dow(f);
      var toca = !h.dias || !h.dias.length || h.dias.indexOf(wd) >= 0;
      if (toca) {
        if (isOk(f, h.id)) cur++;
        else if (i > 0) break;
      }
      f = addDias(f, -1);
    }
    return cur;
  }
  function mejorRachaHab(h) {
    var best = 0, cur = 0, f = addDias(hoy(), -180);
    for (var i = 0; i <= 180; i++) {
      var wd = dow(f);
      var toca = !h.dias || !h.dias.length || h.dias.indexOf(wd) >= 0;
      if (toca) {
        if (isOk(f, h.id)) { cur++; if (cur > best) best = cur; }
        else cur = 0;
      }
      f = addDias(f, 1);
    }
    return best;
  }
  function rachaGlobal() {
    var cur = 0, f = hoy();
    for (var i = 0; i < 365; i++) {
      var hs = habsDe(f);
      if (hs.length) {
        var ok = hs.filter(function (h) { return isOk(f, h.id); }).length;
        if (ok > 0 && ok >= Math.ceil(hs.length * 0.5)) cur++;
        else if (i > 0) break;
      }
      f = addDias(f, -1);
    }
    return cur;
  }
  function mascota(r) {
    if (r >= 7) return [10206, 'Snorlax Gigamax', '¡Racha imparable! Sigue así.'];
    if (r >= 1) return [143, 'Snorlax', 'Buena constancia. ¡No rompas la cadena!'];
    return [446, 'Munchlax', 'Marca un hábito hoy para empezar tu racha.'];
  }

  /* ---------- Toast ---------- */
  var borrado = null, tt = null;
  function aviso(txt, fn) {
    var el = $('toast'); borrado = fn || null;
    el.innerHTML = '<span>' + esc(txt) + '</span>' + (fn ? '<button id="deshacer">Deshacer</button>' : '');
    el.hidden = false; clearTimeout(tt);
    tt = setTimeout(function () { el.hidden = true; borrado = null; }, 6000);
  }
  $('toast').addEventListener('click', function (e) {
    if (e.target.id === 'deshacer' && borrado) { var fn = borrado; borrado = null; $('toast').hidden = true; fn(); cambio(); }
  });

  /* ---------- Vistas ---------- */
  function vHoy() {
    var f = hoy(), hs = habsDe(f), done = hs.filter(function (h) { return isOk(f, h.id); }).length;
    var pct = hs.length ? Math.round(done / hs.length * 100) : 0;
    var rg = rachaGlobal(), m = mascota(rg);
    var h = '<div class="hero"><img src="' + img(m[0]) + '" alt="' + m[1] + '"><div style="flex:1"><small>' + m[1] + ' · Racha global</small><div class="big">' + rg + (rg === 1 ? ' día' : ' días') + '</div><div class="pbar"><div class="pfill" style="width:' + pct + '%"></div></div><small>' + done + ' de ' + hs.length + ' hechos hoy · ' + m[2] + '</small></div></div>';
    if (!hs.length) return h + '<p class="vacio">Hoy no tienes hábitos programados. Toca + para agregar uno.</p>';
    h += '<div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 4px;gap:8px"><div style="display:flex;gap:6px"><button class="badge' + (fHoy === 'all' ? ' hot' : '') + '" data-fhoy="all">Todos</button><button class="badge' + (fHoy === 'pend' ? ' hot' : '') + '" data-fhoy="pend">Pendientes</button></div>' + (done < hs.length ? '<button class="sec sm" id="all-ok">Marcar todo</button>' : '') + '</div>';
    var viewHs = fHoy === 'pend' ? hs.filter(function (hb) { return !isOk(f, hb.id); }) : hs;
    if (!viewHs.length) return h + '<p class="vacio">¡Todo completado hoy! Buen trabajo.</p>';
    viewHs.forEach(function (hb) {
      var ok = isOk(f, hb.id), r = rachaHab(hb);
      h += '<button class="hab' + (ok ? ' ok' : '') + '" data-tog="' + hb.id + '"><span class="hab-chk">' + (ok ? '✓' : '') + '</span><span class="hab-mid"><b>' + esc(hb.nombre) + '</b><small>' + (hb.hora ? '⏰ ' + hb.hora : 'Todo el día') + (hb.nota ? ' · ' + esc(hb.nota) : '') + '</small></span><span class="badge' + (r > 0 ? ' hot' : '') + '">🔥 ' + r + '</span></button>';
    });
    return h;
  }

  function vRachas() {
    var rg = rachaGlobal();
    var totalHechos = 0;
    Object.keys(S.log).forEach(function (f) { totalHechos += Object.keys(S.log[f] || {}).length; });
    var h = '<div class="stats"><div class="stat"><b>' + rg + '</b><small>Racha global</small></div><div class="stat"><b>' + totalHechos + '</b><small>Checks totales</small></div><div class="stat"><b>' + S.habitos.length + '</b><small>Hábitos</small></div></div>';

    // Heatmap de 12 semanas (84 días)
    var fin = hoy(), finDow = dow(fin), offsetFin = 6 - finDow;
    var ini = addDias(fin, -(83 - offsetFin));
    var cells = '';
    for (var i = 0; i < 84; i++) {
      var d = addDias(ini, i);
      if (d > fin) { cells += '<span style="width:16px;height:16px"></span>'; continue; }
      var hs = habsDe(d), done = hs.filter(function (x) { return isOk(d, x.id); }).length;
      var ratio = hs.length ? done / hs.length : 0;
      var cls = ratio === 0 ? '' : ratio < 0.5 ? 'l1' : ratio < 1 ? 'l2' : 'l3';
      cells += '<button class="' + cls + (d === selDia ? ' sel' : '') + '" data-hday="' + d + '" aria-label="' + larga(d) + ': ' + done + ' de ' + hs.length + ' hechos" title="' + d + ': ' + done + '/' + hs.length + '"></button>';
    }
    h += '<h2>Últimas 12 semanas</h2><div class="card"><div class="hm-wrap"><div class="hm">' + cells + '</div></div><div class="hm-lbls"><span>Hace 12 sem.</span><span>Hoy</span></div></div>';

    var sdHabs = habsDe(selDia);
    h += '<h2>' + larga(selDia) + '</h2>';
    if (!sdHabs.length) h += '<p class="vacio">Sin hábitos para este día.</p>';
    else sdHabs.forEach(function (hb) {
      var ok = isOk(selDia, hb.id);
      h += '<div class="fila"><span>' + esc(hb.nombre) + '</span><span class="' + (ok ? 'badge hot' : 'badge') + '">' + (ok ? 'Hecho' : 'Pendiente') + '</span></div>';
    });
    h += '<div class="card"><label>Nota del día<input id="dia-nota" placeholder="¿Cómo te fue ese día?" value="' + esc(S.notas[selDia] || '') + '"></label></div>';

    // Gráfica semanal (últimas 8 semanas)
    var wCols = [];
    for (var w = 7; w >= 0; w--) {
      var totW = 0, okW = 0;
      for (var dd = 0; dd < 7; dd++) {
        var fd = addDias(fin, -(w * 7 + dd));
        var hd = habsDe(fd);
        totW += hd.length;
        okW += hd.filter(function (x) { return isOk(fd, x.id); }).length;
      }
      wCols.push(totW ? Math.round((okW / totW) * 100) : 0);
    }
    var wBars = wCols.map(function (pc, ix) {
      var bh = pc > 0 ? Math.max(6, Math.round((pc / 100) * 68)) : 3;
      var x = 10 + ix * 34, y = 78 - bh;
      return '<rect x="' + x + '" y="' + y + '" width="22" height="' + bh + '" rx="5" fill="' + (pc >= 70 ? 'var(--accent)' : pc > 0 ? 'rgba(74,214,184,.55)' : 'var(--linea)') + '"/><text x="' + (x + 11) + '" y="94" text-anchor="middle" fill="var(--suave)" font-size="9">S' + (ix + 1) + '</text><text x="' + (x + 11) + '" y="' + (y - 3) + '" text-anchor="middle" fill="var(--texto)" font-size="8">' + pc + '%</text>';
    }).join('');
    h += '<h2>Cumplimiento últimos 2 meses</h2><div class="card"><svg viewBox="0 0 288 100" style="width:100%;height:100px;display:block">' + wBars + '</svg></div>';

    h += '<h2>Rachas por hábito</h2>';
    S.habitos.forEach(function (hb) {
      h += '<div class="fila"><span><b>' + esc(hb.nombre) + '</b><br><small class="suave">Mejor: ' + mejorRachaHab(hb) + ' días</small></span><span class="badge hot">🔥 ' + rachaHab(hb) + '</span></div>';
    });
    return h;
  }

  function vHabitos() {
    var h = '<p class="nota">Configura qué hábitos hacer cada día y a qué hora quieres el recordatorio.</p>';
    if (!S.habitos.length) return h + '<p class="vacio">Sin hábitos todavía. Toca + para agregar uno.</p>';
    S.habitos.forEach(function (hb) {
      var diasTxt = (!hb.dias || hb.dias.length === 7) ? 'Todos los días' : hb.dias.map(function (i) { return DIAS[i]; }).join(' · ');
      h += '<div class="card" style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0" data-edhab="' + hb.id + '"><b>' + esc(hb.nombre) + '</b><small style="display:block;color:var(--suave);margin-top:3px">' + diasTxt + (hb.hora ? ' · ⏰ ' + hb.hora : '') + '</small></div><button class="sec sm" data-edhab="' + hb.id + '">Editar</button><button class="x" data-delhab="' + hb.id + '" aria-label="Borrar" style="color:var(--suave);font-size:1.3rem;padding:4px 8px">×</button></div>';
    });
    return h;
  }

  function vAjustes() {
    if (!aj) {
      var f = function (k, t, sub) { return '<button class="menu" data-aj="' + k + '"><span><b>' + t + '</b><small>' + sub + '</small></span><i>›</i></button>'; };
      return f('mas', 'Mascota', S.shiny ? 'Snorlax shiny' : 'Línea Snorlax') +
        f('avi', 'Recordatorios', S.avisos ? 'Activados' : 'Desactivados') +
        f('cop', 'Copia de seguridad', 'Guardar o restaurar tus datos');
    }
    var h = '<button class="atras" data-aj="">‹ Ajustes</button>';
    if (aj === 'mas') {
      h += '<label class="chk"><input type="checkbox" id="aj-shiny"' + (S.shiny ? ' checked' : '') + '> Versión shiny</label>';
      h += '<p class="nota">0 días de racha: Munchlax. 1–6 días: Snorlax. 7+ días: Snorlax Gigamax.</p>';
    } else if (aj === 'avi') {
      h += '<label class="chk"><input type="checkbox" id="aj-avi"' + (S.avisos ? ' checked' : '') + '> Activar recordatorios diarios</label>';
      h += '<p class="nota">Cada hábito con hora configurada envía una notificación los días que te toca hacerlo.</p>';
      h += '<div class="btns"><button class="sec" id="probar">Probar aviso</button></div>';
    } else {
      h += '<p class="nota">Exporta tus hábitos e historial de rachas en formato JSON.</p><div class="btns"><button class="sec" id="descargar">Descargar .json</button><button class="sec" id="importar">Importar .json</button><button class="sec" id="copiar">Copiar texto</button><button class="sec" id="restaurar">Pegar texto</button></div>';
    }
    return h;
  }

  function pintar() {
    document.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); });
    $('titulo').textContent = tab === 'ajustes' && aj ? AJ[aj] : { hoy: 'Hoy', rachas: 'Rachas', habitos: 'Hábitos', ajustes: 'Ajustes' }[tab];
    $('mas').hidden = tab === 'ajustes' || tab === 'rachas';
    var y = window.scrollY;
    $('vista').innerHTML = { hoy: vHoy, rachas: vRachas, habitos: vHabitos, ajustes: vAjustes }[tab]();
    window.scrollTo(0, y);
  }

  /* ---------- Editor de Hábito ---------- */
  function abrirHab(hid) {
    var hb = hid ? S.habitos.filter(function (x) { return x.id === hid; })[0] : null;
    edId = hb ? hb.id : null;
    var actDias = hb && hb.dias ? hb.dias : [0,1,2,3,4,5,6];
    $('info').innerHTML = '<b>' + (hb ? 'Editar hábito' : 'Nuevo hábito') + '</b>' +
      '<label>Nombre<input id="hb-nom" placeholder="Ej: Ir al gym" value="' + esc(hb ? hb.nombre : '') + '"></label>' +
      '<label>Nota (opcional)<input id="hb-nota" placeholder="Ej: Mínimo 40 minutos" value="' + esc(hb ? hb.nota || '' : '') + '"></label>' +
      '<label>Hora de recordatorio (opcional)<input id="hb-hora" type="time" value="' + esc(hb ? hb.hora || '' : '') + '"></label>' +
      '<fieldset class="dias-fs"><legend>Días</legend><div class="dias-row">' + DIAS.map(function (l, i) {
        return '<label><input type="checkbox" name="hbd" value="' + i + '"' + (actDias.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + l + '</span></label>';
      }).join('') + '</div></fieldset>' +
      '<div class="acc"><button class="sec" id="cerrar2">Cancelar</button><button class="pri" id="hb-save">Guardar</button></div>';
    $('hoja2').hidden = false;
  }

  /* ---------- Notificaciones ---------- */
  function LN() { var C = window.Capacitor; return C && C.Plugins && C.Plugins.LocalNotifications; }
  function permiso(ln, pedir) {
    return ln.checkPermissions().then(function (p) { return (pedir && (p.display === 'prompt' || p.display === 'prompt-with-rationale')) ? ln.requestPermissions() : p; });
  }
  function programar() {
    var ln = LN(); if (!ln) return cola;
    cola = cola.then(function () {
      return permiso(ln, S.avisos).then(function (p) {
        return ln.getPending().then(function (pe) {
          var ids = (pe.notifications || []).filter(function (n) { return n.id !== 99999; }).map(function (n) { return { id: n.id }; });
          return ids.length ? ln.cancel({ notifications: ids }) : null;
        }).then(function () {
          if (!S.avisos || p.display !== 'granted') return null;
          var list = [], nid = 1;
          S.habitos.forEach(function (hb) {
            if (!hb.hora) return;
            var hp = hb.hora.split(':'), hh = +hp[0], mm = +hp[1];
            var ds = (hb.dias && hb.dias.length) ? hb.dias : [0,1,2,3,4,5,6];
            ds.forEach(function (d) {
              // Capacitor weekday: 1=Dom .. 7=Sáb; nuestro d: 0=Lun .. 6=Dom
              var cw = d === 6 ? 1 : d + 2;
              list.push({ id: nid++, title: 'Días Snorlax · ' + hb.nombre, body: hb.nota || 'No rompas tu racha hoy.', schedule: { on: { weekday: cw, hour: hh, minute: mm }, repeats: true, allowWhileIdle: true } });
            });
          });
          if (!list.length) return null;
          return ln.schedule({ notifications: list.slice(0, 60) });
        });
      });
    }).catch(function () {});
    return cola;
  }
  function probar() {
    var ln = LN();
    if (!ln) { aviso('Solo funciona en la app instalada.'); return; }
    permiso(ln, true).then(function (p) {
      if (p.display !== 'granted') { aviso('Activa notificaciones en ajustes del celular.'); return; }
      return ln.schedule({ notifications: [{ id: 99999, title: 'Días Snorlax', body: 'Así llegan tus recordatorios diarios.', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true } }] })
        .then(function () { aviso('Aviso enviado: llega en 5 segundos.'); });
    }).catch(function () { aviso('No se pudo programar el aviso.'); });
  }

  function importarTexto(t) {
    try {
      if (String(t || '').length > 500000) throw 0;
      var o = JSON.parse(t);
      if (!o || typeof o !== 'object' || !Array.isArray(o.habitos)) throw 0;
      localStorage.setItem(K, JSON.stringify(o)); S = cargar(); cambio(); aviso('Copia restaurada');
    } catch (e) { aviso('Copia inválida.'); }
  }

  /* ---------- Eventos ---------- */
  document.querySelector('.tabs').addEventListener('click', function (e) {
    if (e.target.dataset.t) { tab = e.target.dataset.t; aj = null; pintar(); window.scrollTo(0, 0); }
  });
  $('eng').onclick = function () { tab = 'ajustes'; aj = null; pintar(); window.scrollTo(0, 0); };
  $('mas').onclick = function () { abrirHab(null); };

  $('hoja2').addEventListener('click', function (e) {
    var i = e.target.id;
    if (e.target === $('hoja2') || i === 'cerrar2') $('hoja2').hidden = true;
    else if (i === 'grest') { var tx = $('rtxt').value.trim(); $('hoja2').hidden = true; if (tx) importarTexto(tx); }
    else if (i === 'hb-save') {
      var nom = $('hb-nom').value.trim(), nota = $('hb-nota').value.trim(), hora = $('hb-hora').value;
      var ds = Array.prototype.slice.call(document.querySelectorAll('input[name="hbd"]:checked')).map(function (c) { return +c.value; });
      if (!nom) { aviso('Escribe un nombre para el hábito.'); return; }
      if (!ds.length) ds = [0,1,2,3,4,5,6];
      if (edId) {
        var hb = S.habitos.filter(function (x) { return x.id === edId; })[0];
        if (hb) { hb.nombre = nom; hb.nota = nota; hb.hora = hora; hb.dias = ds; }
      } else {
        S.habitos.push({ id: id(), nombre: nom, nota: nota, hora: hora, dias: ds });
      }
      $('hoja2').hidden = true; cambio();
    }
  });

  $('vista').addEventListener('click', function (e) {
    var t = e.target, d = t.dataset, i = t.id;
    var ma = t.closest && t.closest('[data-aj]');
    var tg = t.closest && t.closest('[data-tog]');
    var eh = t.closest && t.closest('[data-edhab]');
    if (ma) { aj = ma.dataset.aj || null; pintar(); window.scrollTo(0, 0); }
    else if (tg) toggle(hoy(), tg.dataset.tog);
    else if (d.hday) { selDia = d.hday; pintar(); }
    else if (d.fhoy) { fHoy = d.fhoy; pintar(); }
    else if (i === 'all-ok') {
      var hf = hoy(); S.log[hf] = S.log[hf] || {};
      habsDe(hf).forEach(function (hb) { S.log[hf][hb.id] = 1; });
      guardar(); pintar(); aviso('¡Todos los hábitos completados!');
    }
    else if (d.delhab) {
      var hb = S.habitos.filter(function (x) { return x.id === d.delhab; })[0];
      if (hb) { S.habitos = S.habitos.filter(function (x) { return x !== hb; }); cambio(); aviso('Hábito borrado', function () { S.habitos.push(hb); }); }
    }
    else if (eh) abrirHab(eh.dataset.edhab);
    else if (i === 'probar') probar();
    else if (i === 'descargar') {
      var blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'dias-snorlax-' + hoy() + '.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); aviso('Archivo descargado');
    }
    else if (i === 'importar') { $('file-in').value = ''; $('file-in').click(); }
    else if (i === 'copiar') { var j = JSON.stringify(S); (navigator.clipboard ? navigator.clipboard.writeText(j) : Promise.reject()).then(function () { aviso('Copia copiada'); }, function () { prompt('Copia:', j); }); }
    else if (i === 'restaurar') {
      $('info').innerHTML = '<b>Restaurar copia</b><label>Pega el JSON<input id="rtxt" placeholder="{...}"></label><div class="acc"><button class="sec" id="cerrar2">Cancelar</button><button class="pri" id="grest">Restaurar</button></div>';
      $('hoja2').hidden = false;
    }
  });
  $('vista').addEventListener('change', function (e) {
    if (e.target.id === 'aj-shiny') { S.shiny = e.target.checked; guardar(); }
    else if (e.target.id === 'aj-avi') { S.avisos = e.target.checked; guardar(); programar(); }
    else if (e.target.id === 'dia-nota') {
      var nt = e.target.value.trim();
      if (nt) S.notas[selDia] = nt; else delete S.notas[selDia];
      guardar();
    }
  });
  $('file-in').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var rd = new FileReader(); rd.onload = function () { importarTexto(rd.result); }; rd.readAsText(f);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('hoja2').hidden = true; });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && $('hoja2').hidden && tab !== 'ajustes') { pintar(); programar(); }
  });

  guardar(); pintar(); programar();
})();