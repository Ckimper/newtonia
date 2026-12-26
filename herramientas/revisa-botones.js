/* Revisión de clics: pegar en la consola con el sitio en local (o ejecutar en la página index.html).
   Carga cada página y comprueba que ningún botón o enlace esté tapado. */
window.revisaBotones = async function (paginas, ancho, alto) {
   var f = document.createElement('iframe'), mal = {}, total = 0;
   f.style.cssText = 'position:fixed;left:0;top:0;border:0;z-index:99999;background:#fff;width:' + ancho + 'px;height:' + alto + 'px';
   document.body.appendChild(f);
   for (var p of paginas) {
      await new Promise(function (ok) { f.onload = ok; f.src = p + '?r=' + Math.random(); });
      await new Promise(function (ok) { setTimeout(ok, 250); });
      var d = f.contentDocument, w = f.contentWindow, lista = [];
      d.documentElement.style.scrollBehavior = 'auto';
      var tabs = Array.from(d.querySelectorAll('[role=tab]'));
      var vistas = tabs.length ? tabs : [null];
      for (var tab of vistas) {
         if (tab) tab.click();
         d.querySelectorAll('details').forEach(function (x) { x.open = true; });   /* lo plegado también se revisa */
         for (var e of d.querySelectorAll('a[href], button, summary, select, input:not([type=hidden]), textarea')) {
            if (!e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) continue;
            e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
            var r = e.getClientRects()[0];
            if (!r || r.width < 2 || r.right <= 0 || r.left >= w.innerWidth) continue;
            var n = 0, si = 0, tapa = '';
            for (var i = 1; i < 8; i++) for (var j = 1; j < 6; j++) {
               var x = r.left + r.width * i / 8, y = r.top + r.height * j / 6, t = d.elementFromPoint(x, y);
               if (!t) continue;
               n++;
               if (e === t || e.contains(t) || (t.closest('label') && t.closest('label').contains(e))) si++;
               else tapa = t.tagName + '.' + (t.getAttribute('class') || '');
            }
            total++;
            if (n && si / n < 0.85) lista.push((e.textContent.trim() || e.getAttribute('aria-label') || e.name || e.tagName).slice(0, 30) + ' | ' + si + '/' + n + ' | tapa ' + tapa);
         }
      }
      if (lista.length) mal[p] = { n: lista.length, ej: lista.slice(0, 5) };
   }
   f.remove();
   return { total: total, mal: mal };
};
