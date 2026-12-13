/* Newtonia — equations, study progress, topic search, self-test and the home prism */
(function () {
   'use strict';
   var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
   var T = function (en, es) { return window.frsmI18n.t(en, es); };

   /* ---------- equations: \( … \) inline, \[ … \] display ---------- */
   function typeset() {
      if (window.renderMathInElement) window.renderMathInElement(document.querySelector('.nw-main'), {
         delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
         throwOnError: false
      });
   }
   /* the language switch restores the original text, so equations are set again */
   window.frsmI18n.onChange(typeset);
   window.addEventListener('load', typeset);
   /* building the fixed header cancels the browser's own jump to #section, so do it once the page is ready */
   window.addEventListener('load', function () {
      var el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (el) setTimeout(function () { el.scrollIntoView({ behavior: 'instant' }); }, 60);
   });

   /* ---------- progress: lessons studied, kept in this browser ---------- */
   var KEY = 'newtonia-done';
   function done() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
   function paint() {
      var d = done();
      $$('[data-done-for]').forEach(function (el) { el.hidden = d.indexOf(el.getAttribute('data-done-for')) < 0; });
      $$('[data-mark]').forEach(function (b) {
         var on = d.indexOf(b.getAttribute('data-mark')) >= 0;
         b.setAttribute('aria-pressed', on);
         b.textContent = on ? T('Studied ✓', 'Estudiada ✓') : T('Mark as studied', 'Marcar como estudiada');
      });
   }
   $$('[data-mark]').forEach(function (b) {
      b.addEventListener('click', function () {
         var d = done(), id = b.getAttribute('data-mark'), i = d.indexOf(id);
         if (i < 0) d.push(id); else d.splice(i, 1);
         try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
         paint();
      });
   });
   window.frsmI18n.onChange(paint); paint();
   $$('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });

   /* ---------- version: Ingeniería ('ing') or Física ('fis'), kept in this browser.
      The <head> of each page sets data-ver on <html>; the CSS hides the other version. ---------- */
   var root = document.documentElement, onVer = [];
   function setVer(v, save) {
      root.setAttribute('data-ver', v);
      if (save) try { localStorage.setItem('newtonia-ver', v); } catch (e) {}
      $$('button[data-set-ver]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-ver') === v); });
      $$('a[data-ing]').forEach(function (a) { a.setAttribute('href', a.getAttribute('data-' + v)); });
      onVer.forEach(function (f) { f(); });
   }
   $$('[data-set-ver]').forEach(function (b) { b.addEventListener('click', function () { setVer(b.getAttribute('data-set-ver'), true); }); });
   var hashVer = function () { var m = /^#([if])\d+$/.exec(location.hash); return m && (m[1] === 'i' ? 'ing' : 'fis'); };
   window.addEventListener('hashchange', function () {
      var v = hashVer(); if (!v) return;
      setVer(v, true); document.querySelector(location.hash).scrollIntoView();
   });
   setVer(root.getAttribute('data-ver') || 'ing', !!hashVer());

   /* ---------- topic search (cursos.html) ---------- */
   var q = document.getElementById('buscar');
   if (q) {
      var plain = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
      var filter = function () {
         var v = plain(q.value.trim()), any = false;
         $$('.nw-areas[data-for="' + root.getAttribute('data-ver') + '"] .nw-area').forEach(function (a) {
            var whole = plain(a.querySelector('h2').textContent).indexOf(v) >= 0, hit = whole;
            $$('.nw-topics li', a).forEach(function (li) {
               var ok = whole || plain(li.textContent).indexOf(v) >= 0;
               li.hidden = !ok; hit = hit || ok;
            });
            a.hidden = !hit; any = any || hit;
         });
         document.getElementById('sin-resultados').hidden = any;
      };
      q.addEventListener('input', filter);
      window.frsmI18n.onChange(filter); onVer.push(filter);
   }

   /* ---------- lesson: current section in the tools menu ---------- */
   var links = $$('.lab-subnav a');
   if (links.length) {
      var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
      var spy = function () {
         var cur = 0;
         secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < 200) cur = i; });
         if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4) cur = secs.length - 1;
         if (links[cur].classList.contains('on')) return;
         links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
         var row = links[cur].parentNode;                    /* phones: keep the current pill in view */
         row.scrollLeft = links[cur].offsetLeft - row.offsetLeft - 60;
      };
      window.addEventListener('scroll', spy, { passive: true }); spy();
   }

   /* ---------- prediction (data-predict) and self-test questions ---------- */
   var tests = $$('.nw-q:not([data-predict])'), retry = document.getElementById('reintentar');
   function score() {
      var out = document.getElementById('puntaje'); if (!out) return;
      var ans = tests.filter(function (f) { return f.hasAttribute('data-result'); });
      var ok = ans.filter(function (f) { return f.getAttribute('data-result') === '1'; }).length;
      retry.hidden = !ans.length;
      out.textContent = !ans.length ? '' : T('Correct: ' + ok + ' of ' + ans.length + ' answered.', 'Correctas: ' + ok + ' de ' + ans.length + ' respondidas.');
   }
   $$('.nw-q').forEach(function (f) {
      var opts = $$('.nw-opt', f), why = f.querySelector('.nw-why');
      opts.forEach(function (b) {
         b.addEventListener('click', function () {
            why.hidden = false;
            if (f.hasAttribute('data-predict')) {
               opts.forEach(function (o) { o.classList.toggle('sel', o === b); o.setAttribute('aria-pressed', o === b); });
               return;
            }
            var ok = b.hasAttribute('data-ok');
            opts.forEach(function (o) { o.disabled = true; if (o.hasAttribute('data-ok')) o.classList.add('good'); });
            if (!ok) b.classList.add('bad');
            f.setAttribute('data-result', ok ? 1 : 0);
            score();
         });
      });
   });
   window.frsmI18n.onChange(score);
   if (retry) retry.addEventListener('click', function () {
      tests.forEach(function (f) {
         f.removeAttribute('data-result'); f.querySelector('.nw-why').hidden = true;
         $$('.nw-opt', f).forEach(function (o) { o.disabled = false; o.classList.remove('good', 'bad'); });
      });
      score(); document.getElementById('autoevaluacion').scrollIntoView();
   });

   /* ---------- home: white light enters the prism, each colour leads to an area ---------- */
   var svg = document.getElementById('prisma');
   if (svg) {
      var draw = function () {
         var rows = $$('.nw-spectrum ul[data-for="' + root.getAttribute('data-ver') + '"] li');
         var box = svg.getBoundingClientRect(), W = box.width, H = box.height; if (!W) return;
         svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
         var side = Math.min(170, W * 0.62), h = side * 0.866, cx = W * 0.42, top = 14;
         var y = top + h * 0.56, half = side / 2 * 0.56, xi = cx - half, xo = cx + half;
         var g = '<defs><linearGradient id="haz" gradientUnits="userSpaceOnUse" x1="0" x2="' + xi + '" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff"/></linearGradient></defs>' +
            '<line x1="' + (xi - 900) + '" y1="' + (y + 378) + '" x2="' + xi + '" y2="' + y + '" stroke="url(#haz)" stroke-width="5"/>';
         rows.forEach(function (li, i) {
            var r = li.getBoundingClientRect(), ty = r.top - box.top + r.height / 2, c = getComputedStyle(li).getPropertyValue('--area');
            var k = (i - 3) * side * 0.012, ex = xo + k * 0.577, ey = y + k;   /* exit point, on the right face */
            g += '<line x1="' + xi + '" y1="' + y + '" x2="' + ex + '" y2="' + ey + '" stroke="' + c + '" stroke-width="1.5"/>' +
               '<line class="nw-ray" x1="' + ex + '" y1="' + ey + '" x2="' + W + '" y2="' + ty + '" stroke="' + c + '"/>';
         });
         g += '<path d="M' + cx + ' ' + top + 'L' + (cx + side / 2) + ' ' + (top + h) + 'H' + (cx - side / 2) + 'Z" fill="rgba(255,255,255,.1)" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>';
         svg.innerHTML = g;
      };
      $$('.nw-spectrum li').forEach(function (li) {
         var i = $$('li', li.parentNode).indexOf(li);
         var on = function (v) { return function () { var r = svg.querySelectorAll('.nw-ray')[i]; if (r) r.classList.toggle('on', v); }; };
         li.addEventListener('mouseenter', on(true)); li.addEventListener('mouseleave', on(false));
         li.addEventListener('focusin', on(true)); li.addEventListener('focusout', on(false));
      });
      draw(); window.addEventListener('resize', draw); window.addEventListener('load', draw); onVer.push(draw);
   }
})();
