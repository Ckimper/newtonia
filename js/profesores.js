/* Directorio de profesores particulares (3.1): tarjetas y formulario de registro */
(function () {
   'use strict';
   var I = window.frsmI18n;
   var T = function (en, es) { return I ? I.t(en, es) : es; };
   var LADO = 288;                          /* px de la foto cuadrada; viaja como texto en la solicitud */
   var WEB3FORMS_KEY = '61a1000a-c8af-4024-b55a-b91260cb0723';      /* la misma del contacto de la página personal */
   var CURSOS = { general: ['General Physics', 'Física General'], fisica: ['Physics', 'Física'], laboratorios: ['Labs', 'Laboratorios'] };
   var MODO = { '': ['', ''], linea: ['Online', 'En línea'], presencial: ['In person', 'Presencial'], ambas: ['Online or in person', 'En línea o presencial'] };
   var lista = window.NW_PROFESORES || [], admin = lista[0] || {};

   function el(tag, clase, texto) {
      var e = document.createElement(tag);
      if (clase) e.className = clase;
      if (texto) e.textContent = texto;
      return e;
   }
   function numero(w) {                     /* solo dígitos; a Puerto Rico se le añade el 1 */
      var d = String(w || '').replace(/\D/g, '');
      if (d.length === 10 && /^(787|939)/.test(d)) d = '1' + d;
      return d.length >= 8 && d.length <= 15 ? d : '';
   }
   function fotoSegura(f) {
      return /^images\/profesores\/[\w.-]+$/.test(f) || /^data:image\/jpeg;base64,/.test(f) ? f : '';
   }
   function boton(href, texto, clase) {
      var a = el('a', 'pub-btn' + (clase ? ' ' + clase : ''), texto);
      a.href = href;
      if (/^https:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
   }
   function tarjeta(p, muestra) {
      var art = el('article', 'pf-card');
      var img = el('img', 'pf-foto');
      img.src = fotoSegura(p.foto) || 'images/profesores/sin-foto.svg';
      img.alt = fotoSegura(p.foto) ? T('Photo of ', 'Foto de ') + (p.nombre || '') : '';
      img.width = img.height = 144;
      art.appendChild(img);
      art.appendChild(el('h3', 'pf-nombre', p.nombre || T('Your name', 'Tu nombre')));
      var det = T(p.detalleEn || p.detalle, p.detalle);
      if (det) art.appendChild(el('p', 'pf-detalle', det));
      var ul = el('ul', 'pf-cursos');
      (p.cursos || []).forEach(function (c) { if (CURSOS[c]) ul.appendChild(el('li', '', T(CURSOS[c][0], CURSOS[c][1]))); });
      if (p.otros) ul.appendChild(el('li', '', p.otros));
      art.appendChild(ul);
      var m = MODO[p.modalidad || ''];
      if (m && m[0]) art.appendChild(el('p', 'pf-modo', T(m[0], m[1])));
      var acc = el('div', 'pf-acciones'), w = numero(p.whatsapp);
      var saludo = T('Hello, I found you on Newtonia and I am looking for physics tutoring.', 'Hola, te encontré en Newtonia y busco clases particulares de física.');
      if (w) acc.appendChild(boton('https://wa.me/' + w + '?text=' + encodeURIComponent(saludo), 'WhatsApp'));
      if (p.correo) acc.appendChild(boton('mailto:' + p.correo + '?subject=' + encodeURIComponent(T('Physics tutoring (Newtonia)', 'Clases de física (Newtonia)')) + '&body=' + encodeURIComponent(saludo), T('Email', 'Correo'), 'ghost'));
      if (muestra) Array.prototype.forEach.call(acc.children, function (a) { a.removeAttribute('href'); });
      art.appendChild(acc);
      if (p.correo) art.appendChild(el('p', 'pf-correo', p.correo));
      return art;
   }

   var grid = document.getElementById('pf-lista');
   var form = document.getElementById('pf-form');
   var vista = document.getElementById('pf-vista');
   var aviso = document.getElementById('pf-aviso');
   var foto = '';

   function ficha() {
      var d = new FormData(form), v = function (k) { return String(d.get(k) || '').trim(); };
      return { nombre: v('nombre'), detalle: v('detalle'), cursos: d.getAll('cursos'), otros: v('otros'),
         modalidad: v('modalidad'), correo: v('correo'), whatsapp: v('whatsapp'), foto: foto };
   }
   function pinta() {
      grid.textContent = '';
      var visibles = lista.filter(function (p) { return !p.oculto; });
      visibles.forEach(function (p) { grid.appendChild(tarjeta(p)); });
      if (!visibles.length) grid.appendChild(el('p', 'pf-vacio', T('Registration is open: the first tutors will appear here soon.', 'El registro está abierto: pronto aparecerán aquí los primeros profesores.')));
      vista.textContent = '';
      vista.appendChild(tarjeta(ficha(), true));
   }

   /* la foto se recorta al cuadrado central y se reduce para que pese poco */
   function prepara(archivo) {
      var url = URL.createObjectURL(archivo), img = new Image();
      img.onload = function () {
         var c = document.createElement('canvas'), x = c.getContext('2d');
         var lado = Math.min(img.naturalWidth, img.naturalHeight);
         c.width = c.height = Math.min(LADO, lado);      /* no se amplían las fotos pequeñas */
         x.fillStyle = '#fff';
         x.fillRect(0, 0, c.width, c.height);
         x.imageSmoothingQuality = 'high';
         x.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, c.width, c.height);
         foto = c.toDataURL('image/jpeg', 0.82);
         URL.revokeObjectURL(url);
         aviso.textContent = '';
         pinta();
      };
      img.onerror = function () {
         URL.revokeObjectURL(url);
         foto = '';
         aviso.textContent = T('That file could not be read as an image. Try a JPG or PNG.', 'Ese archivo no se pudo leer como imagen. Prueba con un JPG o PNG.');
         pinta();
      };
      img.src = url;
   }

   function valida() {
      if (!form.reportValidity()) return null;
      var f = ficha(), falta = '';
      if (!numero(f.whatsapp)) falta = T('Write the WhatsApp number with its country code.', 'Escribe el WhatsApp con su código de país.');
      else if (!f.cursos.length && !f.otros) falta = T('Choose at least one course.', 'Elige al menos un curso.');
      else if (!f.foto) falta = T('Add your photo.', 'Añade tu foto.');
      aviso.textContent = falta;
      return falta ? null : f;
   }
   function descarga(f) {
      var a = el('a'), url = URL.createObjectURL(new Blob([JSON.stringify(f, null, 2)], { type: 'application/json' }));
      a.href = url;
      a.download = 'ficha-profesor.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
   }

   form.addEventListener('input', function (ev) { if (ev.target.type !== 'file') pinta(); });
   form.elements.foto.addEventListener('change', function () { if (this.files[0]) prepara(this.files[0]); });
   /* si el envío falla: se descarga la ficha y se abre un correo para adjuntarla */
   function respaldo(f) {
      descarga(f);
      var cuerpo = T('I want to register as a tutor on Newtonia. I attach the file ficha-profesor.json.', 'Quiero registrarme como profesor en Newtonia. Adjunto el archivo ficha-profesor.json.') +
         '\n\n' + f.nombre + '\n' + f.correo + '\n' + f.whatsapp;
      var a = el('a', 'nw-link', T('open the email', 'abre el correo'));
      a.href = 'mailto:' + admin.correo + '?subject=' + encodeURIComponent('Newtonia: registro de profesor') + '&body=' + encodeURIComponent(cuerpo);
      aviso.textContent = T('It could not be sent. Your file ficha-profesor.json was downloaded: attach it and ', 'No se pudo enviar. Se descargó ficha-profesor.json: adjúntalo y ');
      aviso.appendChild(a);
      aviso.appendChild(document.createTextNode(T(' to ', ' para ') + admin.correo + '.'));
   }

   var enviando = false;
   form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (enviando || form.elements.botcheck.checked) return;      /* casilla oculta contra robots */
      var f = valida();
      if (!f) return;
      var boton = form.querySelector('[type=submit]');
      enviando = boton.disabled = true;
      aviso.textContent = T('Sending...', 'Enviando...');
      fetch('https://api.web3forms.com/submit', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
         body: JSON.stringify({
            access_key: WEB3FORMS_KEY, subject: 'Newtonia: registro de profesor', from_name: 'Newtonia',
            name: f.nombre, email: f.correo, whatsapp: f.whatsapp,
            cursos: f.cursos.concat(f.otros ? [f.otros] : []).join(', '),
            ficha: JSON.stringify(f)
         })
      })
         .then(function (r) { return r.json(); })
         .then(function (r) {
            if (!r || !r.success) throw new Error('rechazado');
            form.reset();
            foto = '';
            pinta();
            aviso.textContent = T('Thank you! Your application was sent. Your card appears once it is reviewed.', '¡Gracias! Tu solicitud se envió. Tu tarjeta aparece después de revisarla.');
         })
         .catch(function () { respaldo(f); })
         .then(function () { enviando = boton.disabled = false; });
   });

   if (I) I.onChange(function () { aviso.textContent = ''; pinta(); });
   pinta();
})();
