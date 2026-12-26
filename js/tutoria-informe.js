/* TutorIA, tu informe paso a paso: siete pasos con preguntas guía y un prompt que revisa sin escribir,
   avance guardado en el navegador y esqueleto LaTeX para las plantillas de Overleaf */
(function () {
   'use strict';
   var box = document.getElementById('inf-pasos'), esq = document.getElementById('inf-esqueleto');
   if (!box) return;
   var I = window.frsmI18n, L = function () { return I && I.lang === 'en' ? 1 : 0; };
   var T = function (en, es) { return L() ? en : es; };
   var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

   /* lo que se guarda: campos, pasos hechos y paso abierto */
   var KEY = 'newtonia-informe', st;
   try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { st = {}; }
   st.v = st.v || {}; st.hecho = st.hecho || []; st.paso = st.paso || 0;
   var save = function () { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };

   var CURSOS = [['Laboratorio de Física I (FISI 3173)', 'Physics Laboratory I (FISI 3173)'], ['Laboratorio de Física II (FISI 3174)', 'Physics Laboratory II (FISI 3174)']];
   var F = {
      curso: { l: ['Laboratorio', 'Lab course'], sel: CURSOS },
      experimento: { l: ['Experimento', 'Experiment'], p: ['péndulo simple', 'simple pendulum'] },
      magnitud: { l: ['Magnitud que obtienes', 'Quantity you obtain'], p: ['la aceleración gravitacional g', 'the gravitational acceleration g'] },
      referencia: { l: ['Valor de referencia', 'Reference value'], p: ['9.80 m/s²', '9.80 m/s²'] },
      ia: { l: ['Herramienta de IA', 'AI tool'], p: ['ChatGPT, Claude, Gemini o Copilot', 'ChatGPT, Claude, Gemini or Copilot'] }
   };
   var COMUN = ['curso', 'experimento', 'magnitud', 'referencia'];

   /* encabezado fijo de todos los prompts: el límite va primero */
   var CAB = ['Actúa como instructor de {curso}. Reglas para toda la conversación: no escribas ni reescribas mi texto; no me des resultados, frases ni párrafos para copiar; responde con preguntas o con una lista de problemas, cada uno indicando dónde está; usa los criterios de la rúbrica de informes del RUM.\n\n',
      'Act as my instructor for {curso}. Rules for the whole conversation: don’t write or rewrite my text; don’t give me results, sentences or paragraphs to copy; answer with questions or with a list of problems, each saying where it is; use the criteria of the RUM lab report rubric.\n\n'];

   /* cada paso: título, peso en la rúbrica, lo haces tú, preguntas guía, la IA no hace, etiqueta del texto, prompt */
   var P = [
      { t: ['Antes de medir', 'Before measuring'], peso: ['', ''],
        tu: ['Escribe en una o dos frases la pregunta del experimento y lo que esperas obtener.', 'Write in one or two sentences the question of the experiment and what you expect to get.'],
        q: [['¿Qué magnitud quieres obtener y de qué ecuación sale?', '¿Qué vas a variar, qué vas a medir y qué mantienes fijo?', '¿Con qué instrumento mides cada cosa y cuál es su resolución?'],
            ['Which quantity do you want and which equation gives it?', 'What will you vary, what will you measure and what stays fixed?', 'Which instrument measures each thing and what is its resolution?']],
        no: ['No te da la hipótesis ni el procedimiento.', 'It doesn’t give you the hypothesis or the procedure.'],
        campo: ['Tu pregunta y tu predicción', 'Your question and your prediction'],
        p: ['Voy a hacer el experimento de {experimento} para obtener {magnitud}. Esta es mi pregunta y mi predicción:\n{texto}\n\nNo me des la respuesta ni el procedimiento. Hazme, una a la vez, hasta cinco preguntas que me ayuden a precisar qué varío, qué mido, qué mantengo fijo, con qué instrumento y con qué incertidumbre. Espera mi respuesta antes de la siguiente. Al final, dime en una lista qué quedó claro y qué debo revisar en el manual.',
            'I’m going to do the {experimento} experiment to obtain {magnitud}. This is my question and my prediction:\n{texto}\n\nDon’t give me the answer or the procedure. Ask me, one at a time, up to five questions that help me pin down what I vary, what I measure, what stays fixed, with which instrument and with what uncertainty. Wait for my answer before the next one. At the end, list what is clear and what I should check in the manual.'] },
      { t: ['Datos y cómputos', 'Data and calculations'], peso: ['15 %', '15%'],
        tu: ['Ordena tus tablas con número, título, unidades e incertidumbre, y escribe un ejemplo de cada cómputo.', 'Lay out your tables with number, title, units and uncertainty, and write one worked example of each calculation.'],
        q: [['¿Cada columna tiene unidades y su incertidumbre?', '¿Las cifras de cada valor concuerdan con su incertidumbre?', '¿Hay un ejemplo de cada cómputo, con números y unidades?'],
            ['Does every column have units and its uncertainty?', 'Do the digits of each value match its uncertainty?', 'Is there one example of each calculation, with numbers and units?']],
        no: ['No completa tus tablas ni hace tus cálculos.', 'It doesn’t fill in your tables or do your calculations.'],
        campo: ['Tu tabla y un ejemplo de cómputo', 'Your table and one worked calculation'],
        p: ['Esta es la tabla de datos y un ejemplo de cómputo de mi informe de {experimento}:\n{texto}\n\nNo calcules los valores ni completes la tabla. Revisa solo: unidades, incertidumbres, cifras significativas coherentes con la incertidumbre, el título de la tabla y si el ejemplo de cómputo se puede seguir. Dame una lista de problemas, cada uno con la fila o columna donde está y la pregunta que debo hacerme para corregirlo.',
            'This is the data table and one worked calculation from my {experimento} report:\n{texto}\n\nDon’t calculate the values or fill in the table. Check only: units, uncertainties, significant figures consistent with the uncertainty, the table title and whether the worked example can be followed. Give me a list of problems, each with the row or column where it is and the question I should ask myself to fix it.'] },
      { t: ['Análisis', 'Analysis'], peso: ['35 %', '35%'],
        tu: ['Haz la gráfica y el ajuste, obtén tu resultado con su incertidumbre y calcula el error porcentual.', 'Make the graph and the fit, get your result with its uncertainty and work out the percent error.'],
        q: [['¿Qué forma esperas de la gráfica y por qué?', '¿Qué significan la pendiente y el intercepto según tu modelo?', '¿Cómo sale tu resultado y su incertidumbre del ajuste?'],
            ['What shape do you expect for the graph, and why?', 'What do the slope and intercept mean in your model?', 'How do your result and its uncertainty come out of the fit?']],
        no: ['No calcula tu resultado ni escribe tu análisis.', 'It doesn’t calculate your result or write your analysis.'],
        campo: ['Tu resultado con incertidumbre y cómo lo obtuviste', 'Your result with uncertainty and how you got it'],
        p: ['Este es mi análisis para obtener {magnitud} en el experimento de {experimento}. Valor de referencia: {referencia}.\n{texto}\n\nNo me des el resultado correcto ni redactes el análisis. Hazme preguntas, una a la vez, sobre qué relación lineal usé, qué representan la pendiente y el intercepto, cómo propagué la incertidumbre y cómo calculé el error porcentual. Si encuentras un error, dime en qué paso está y dame una pista, no la corrección.',
            'This is my analysis to obtain {magnitud} in the {experimento} experiment. Reference value: {referencia}.\n{texto}\n\nDon’t give me the correct result or write the analysis. Ask me questions, one at a time, about which linear relation I used, what the slope and intercept represent, how I propagated the uncertainty and how I worked out the percent error. If you find a mistake, tell me which step it is in and give me a hint, not the fix.'] },
      { t: ['Discusión de errores', 'Error discussion'], peso: ['parte del análisis', 'part of the analysis'],
        tu: ['Compara tu resultado con la referencia y explica cada fuente de error con evidencia de tus datos.', 'Compare your result with the reference and explain each source of error with evidence from your data.'],
        q: [['¿Tu resultado es compatible con la referencia dentro de la incertidumbre?', '¿Cada fuente de error explica si tu valor salió mayor o menor?', '¿Qué cambiarías para reducir el error más grande?'],
            ['Is your result compatible with the reference within the uncertainty?', 'Does each source of error explain whether your value came out higher or lower?', 'What would you change to reduce the largest error?']],
        no: ['No inventa fuentes de error ni acepta «error humano».', 'It doesn’t invent sources of error or accept “human error”.'],
        campo: ['Tu discusión de errores', 'Your error discussion'],
        p: ['Esta es la discusión de errores de mi informe de {experimento}. Obtuve {magnitud} y la comparo con {referencia}.\n{texto}\n\nNo la reescribas. Para cada fuente de error que menciono, pregúntame qué evidencia de mis datos la apoya y si explica la dirección de la diferencia con la referencia. Señala las frases vagas, como «error humano» o «errores de medición», y pregúntame qué quise decir exactamente.',
            'This is the error discussion of my {experimento} report. I obtained {magnitud} and compare it with {referencia}.\n{texto}\n\nDon’t rewrite it. For each source of error I mention, ask me what evidence from my data supports it and whether it explains the direction of the difference from the reference. Point out vague phrases, such as “human error” or “measurement errors”, and ask me what exactly I meant.'] },
      { t: ['Conclusiones', 'Conclusions'], peso: ['10 %', '10%'],
        tu: ['Responde la pregunta del paso 1 con tu número, sus unidades, su incertidumbre y lo que significa.', 'Answer the question from step 1 with your number, its units, its uncertainty and what it means.'],
        q: [['¿Contestas la pregunta que escribiste antes de medir?', '¿Cada conclusión tiene número, unidades e incertidumbre?', '¿Afirmas algo que tus datos no muestran?'],
            ['Do you answer the question you wrote before measuring?', 'Does each conclusion have a number, units and uncertainty?', 'Do you claim anything your data don’t show?']],
        no: ['No escribe tus conclusiones.', 'It doesn’t write your conclusions.'],
        campo: ['Tus conclusiones', 'Your conclusions'],
        p: ['El objetivo de mi experimento de {experimento} era obtener {magnitud}. Estas son mis conclusiones:\n{texto}\n\nNo las reescribas. Dime en una lista corta: si responden el objetivo, qué afirmación no tiene número, unidades o incertidumbre, y qué afirmación va más allá de lo que muestran mis datos.',
            'The goal of my {experimento} experiment was to obtain {magnitud}. These are my conclusions:\n{texto}\n\nDon’t rewrite them. Tell me in a short list: whether they answer the goal, which statement lacks a number, units or uncertainty, and which statement goes beyond what my data show.'] },
      { t: ['Introducción y resumen', 'Introduction and abstract'], peso: ['10 % + 10 %', '10% + 10%'],
        tu: ['Escríbelos al final: la teoría que pones a prueba, con ecuaciones numeradas, y un resumen de 8 a 10 líneas en pasado.', 'Write them last: the theory you are testing, with numbered equations, and an 8 to 10 line abstract in the past tense.'],
        q: [['¿La introducción tiene solo la teoría que pones a prueba?', '¿El resumen dice objetivo, método, resultado con incertidumbre y conclusión?', '¿Cada ecuación tiene sus variables definidas y sus condiciones de validez?'],
            ['Does the introduction contain only the theory you are testing?', 'Does the abstract give the goal, method, result with uncertainty and conclusion?', 'Does each equation have its variables defined and its conditions of validity?']],
        no: ['No escribe tu resumen ni tu introducción.', 'It doesn’t write your abstract or your introduction.'],
        campo: ['Tu introducción o tu resumen', 'Your introduction or your abstract'],
        p: ['Esta es una parte de mi informe de {experimento}:\n{texto}\n\nNo la reescribas ni propongas frases. Si es el resumen, revisa que tenga objetivo, método, resultado numérico con incertidumbre y conclusión, en 8 a 10 líneas y en pasado. Si es la introducción, revisa que tenga solo la teoría que se pone a prueba, ecuaciones numeradas con sus variables definidas y condiciones de validez, y que cierre con el objetivo. Dime qué falta y qué sobra, en una lista.',
            'This is part of my {experimento} report:\n{texto}\n\nDon’t rewrite it or suggest sentences. If it is the abstract, check that it has the goal, method, numerical result with uncertainty and conclusion, in 8 to 10 lines and in the past tense. If it is the introduction, check that it has only the theory being tested, numbered equations with their variables defined and conditions of validity, and that it ends with the goal. Tell me what is missing and what is extra, in a list.'] },
      { t: ['Revisión final', 'Final check'], peso: ['10 % referencias', '10% references'],
        tu: ['Pasa la lista de revisión de Informes en LaTeX y comprueba que los números coinciden en todo el informe.', 'Go through the checklist in Reports in LaTeX and make sure the numbers match across the whole report.'],
        q: [['¿El valor de tu resultado es el mismo en el resumen, el análisis y las conclusiones?', '¿Cada tabla y figura se menciona en el texto?', '¿Todas las referencias están en formato IEEE y se citan en el texto?'],
            ['Is your result the same in the abstract, the analysis and the conclusions?', 'Is every table and figure mentioned in the text?', 'Are all references in IEEE format and cited in the text?']],
        no: ['No da el visto bueno por ti: la lista la pasas tú.', 'It doesn’t sign off for you: you go through the checklist.'],
        campo: ['Tu resultado como aparece en cada sección, y tus referencias', 'Your result as it appears in each section, and your references'],
        p: ['Revisa la consistencia de mi informe de {experimento}. Estos son los valores de {magnitud} tal como aparecen en el resumen, el análisis y las conclusiones, y mi lista de referencias:\n{texto}\n\nNo reescribas nada. Dime si los valores coinciden entre secciones, con las mismas cifras y unidades, y qué referencia no sigue el formato IEEE, indicando el dato que le falta (autor, título, revista o editorial, año, páginas).',
            'Check the consistency of my {experimento} report. These are the values of {magnitud} as they appear in the abstract, the analysis and the conclusions, and my reference list:\n{texto}\n\nDon’t rewrite anything. Tell me whether the values match between sections, with the same digits and units, and which reference doesn’t follow IEEE format, naming the missing item (author, title, journal or publisher, year, pages).'] }
   ];

   function valor(k) {
      if (k === 'curso') return CURSOS[+st.v.curso || 0][L()];
      if (k === 'texto') return (st.v['texto' + st.paso] || '').trim();
      return (st.v[k] || '').trim();
   }
   function arma() {
      var t = CAB[L()] + P[st.paso].p[L()], html = '', txt = '';
      t.split(/(\{\w+\})/).forEach(function (pz) {
         var m = /^\{(\w+)\}$/.exec(pz);
         if (!m) { html += esc(pz); txt += pz; return; }
         var v = valor(m[1]), lab = m[1] === 'texto' ? P[st.paso].campo[L()] : F[m[1]].l[L()];
         if (v) { html += '<mark>' + esc(v) + '</mark>'; txt += v; }
         else { var e = '[' + lab.toLowerCase() + ']'; html += '<mark class="tu-off">' + esc(e) + '</mark>'; txt += e; }
      });
      return { html: html, txt: txt };
   }
   function campo(k, ancho) {
      var f = F[k], id = 'inf-' + k, v = st.v[k] == null ? '' : st.v[k], lab = '<label for="' + id + '">' + esc(f.l[L()]) + '</label>';
      if (f.sel) return '<div class="tu-field">' + lab + '<select id="' + id + '" data-k="' + k + '">' + f.sel.map(function (o, i) { return '<option value="' + i + '"' + (+v === i ? ' selected' : '') + '>' + esc(o[L()]) + '</option>'; }).join('') + '</select></div>';
      return '<div class="tu-field' + (ancho ? ' tu-wide' : '') + '">' + lab + '<input id="' + id + '" data-k="' + k + '" type="text" value="' + esc(v) + '" placeholder="' + esc(T('e.g. ', 'p. ej., ') + f.p[L()]) + '"></div>';
   }
   function copia(t, st0) {
      var ok = function () { st0.textContent = T('Copied.', 'Copiado.'); setTimeout(function () { st0.textContent = ''; }, 4000); };
      var plan = function () { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (x) { st0.textContent = T('Select the text and copy it by hand.', 'Selecciona el texto y cópialo a mano.'); } a.remove(); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, plan); else plan();
   }


   /* en móvil la lista se desplaza de lado: deja visible el elemento activo */
   function alActivo(box) { var l = box.querySelector('.tu-list'), b = l && l.querySelector('[aria-pressed="true"]'); if (l && b && l.scrollWidth > l.clientWidth) l.scrollLeft = b.parentNode.offsetLeft - l.offsetLeft - 8; }

   /* ---------- los siete pasos ---------- */
   function pinta(foco) {
      var l = L(), p = P[st.paso], n = st.hecho.length, hecho = st.hecho.indexOf(st.paso) >= 0;
      var h = '<div class="inf-comun"><p class="inf-sub">' + esc(T('Fill these in once; every step uses them.', 'Llénalos una vez; los usan todos los pasos.')) + '</p><div class="tu-fields inf-4">' + COMUN.map(function (k) { return campo(k); }).join('') + '</div></div>';
      h += '<div class="inf-avance"><span>' + esc(T(n + ' of 7 steps done', n + ' de 7 pasos hechos')) + '</span><span class="inf-barra" role="progressbar" aria-valuemin="0" aria-valuemax="7" aria-valuenow="' + n + '" aria-label="' + esc(T('Report progress', 'Avance del informe')) + '"><i style="width:' + (n / 7 * 100).toFixed(1) + '%"></i></span></div>';
      h += '<div class="tu-b-body"><ol class="tu-list inf-lista">' + P.map(function (x, i) {
         var ok = st.hecho.indexOf(i) >= 0;
         return '<li><button type="button" data-paso="' + i + '" aria-pressed="' + (i === st.paso) + '"' + (ok ? ' class="inf-ok"' : '') + '><b><span class="inf-n" aria-hidden="true">' + (ok ? '✓' : i + 1) + '</span>' + esc(x.t[l]) + (ok ? '<span class="sr-only"> (' + esc(T('done', 'hecho')) + ')</span>' : '') + '</b>' + (x.peso[l] ? '<span>' + esc(T('Rubric: ', 'Rúbrica: ') + x.peso[l]) + '</span>' : '') + '</button></li>';
      }).join('') + '</ol>';
      h += '<div class="tu-panel"><h3>' + (st.paso + 1) + '. ' + esc(p.t[l]) + '</h3>' +
         '<p class="inf-tu"><b>' + esc(T('You do: ', 'Lo haces tú: ')) + '</b>' + esc(p.tu[l]) + '</p>' +
         '<p class="inf-qh">' + esc(T('Ask yourself first', 'Pregúntate primero')) + '</p><ul class="inf-q">' + p.q[l].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
         '<p class="inf-no"><b>' + esc(T('Limit: ', 'Límite: ')) + '</b>' + esc(p.no[l]) + '</p>' +
         '<div class="tu-fields"><div class="tu-field tu-wide"><label for="inf-texto">' + esc(p.campo[l]) + '</label><textarea id="inf-texto" data-k="texto" rows="4" placeholder="' + esc(T('Write or paste only this part', 'Escribe o pega solo esta parte')) + '">' + esc(st.v['texto' + st.paso] || '') + '</textarea></div></div>' +
         '<details class="inf-ver"' + (verPrompt ? ' open' : '') + '><summary>' + esc(T('See the prompt', 'Ver el prompt')) + '</summary><div class="tu-out" aria-live="polite"></div></details>' +
         '<div class="tu-actions"><button type="button" class="pub-btn" data-copy>' + esc(T('Copy prompt', 'Copiar prompt')) + '</button>' +
         '<label class="tu-check inf-hecho"><input type="checkbox" data-hecho' + (hecho ? ' checked' : '') + '> ' + esc(T('I finished this step', 'Terminé este paso')) + '</label>' +
         (st.paso < 6 ? '<button type="button" class="tu-clear" data-paso="' + (st.paso + 1) + '">' + esc(T('Next step', 'Paso siguiente')) + '</button>' : '') +
         '<span class="tu-status" role="status"></span></div></div></div>';
      box.innerHTML = h;
      alActivo(box);
      salida();
      if (foco) { var b = box.querySelector(foco); if (b) b.focus(); }
   }
   var verPrompt = false;
   box.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('inf-ver')) verPrompt = e.target.open; }, true);
   function salida() { var o = box.querySelector('.tu-out'); if (o) o.innerHTML = arma().html; }

   box.addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-k'); if (!k) return;
      st.v[k === 'texto' ? 'texto' + st.paso : k] = e.target.value; save(); salida();
      if (esq && (k === 'curso' || k === 'experimento')) pintaEsq();
   });
   box.addEventListener('change', function (e) {
      if (!e.target.hasAttribute('data-hecho')) return;
      var i = st.hecho.indexOf(st.paso);
      if (e.target.checked && i < 0) st.hecho.push(st.paso); else if (!e.target.checked && i >= 0) st.hecho.splice(i, 1);
      save(); pinta('[data-hecho]');
   });
   box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-paso')) { st.paso = +b.getAttribute('data-paso'); save(); pinta('.inf-lista [data-paso="' + st.paso + '"]'); }
      else if (b.hasAttribute('data-copy')) copia(arma().txt, box.querySelector('.tu-status'));
   });

   /* ---------- esqueleto LaTeX: el bloque DATOS de las plantillas y una tabla vacía ---------- */
   var E = {
      titulo: { l: ['Título', 'Title'], p: ['Determinación de g con un péndulo simple', 'Measuring g with a simple pendulum'], w: 1 },
      autores: { l: ['Autores', 'Authors'], p: ['Ana Ríos, Luis Vega y Marta Cruz', 'Ana Ríos, Luis Vega and Marta Cruz'], w: 1 },
      seccion: { l: ['Sección', 'Section'], p: ['040', '040'] },
      numero: { l: ['Número del experimento', 'Experiment number'], p: ['3', '3'] },
      instructor: { l: ['Instructor', 'Instructor'], p: ['Nombre del instructor', 'Instructor’s name'] },
      fecha: { l: ['Fecha del experimento', 'Date of the experiment'], p: ['12 de febrero de 2027', '12 February 2027'] },
      columnas: { l: ['Columnas de la tabla: nombre (unidad) ± incertidumbre, separadas por ;', 'Table columns: name (unit) ± uncertainty, separated by ;'], p: ['L (m) ±0.001; t10 (s) ±0.2; T (s) ±0.02', 'L (m) ±0.001; t10 (s) ±0.2; T (s) ±0.02'], w: 1 },
      filas: { l: ['Filas', 'Rows'], p: ['5', '5'] }
   };
   var tex = function (s) {
      return String(s).replace(/[\\{}&%$#_~^]/g, function (c) { return { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '&': '\\&', '%': '\\%', '$': '\\$', '#': '\\#', '_': '\\_', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' }[c]; });
   };
   function armaTex() {
      var v = function (k, d) { var x = (st.v['e-' + k] || '').trim(); return x ? tex(x) : d; };
      var cols = (st.v['e-columnas'] || '').split(';').map(function (s) { return s.trim(); }).filter(Boolean), n = Math.min(30, Math.max(1, parseInt(st.v['e-filas'], 10) || 5));
      if (!cols.length) cols = [T('quantity (unit)', 'magnitud (unidad)'), T('quantity (unit)', 'magnitud (unidad)')];
      var nom = cols.map(function (c) { var m = c.split(/±|\+-|\+\/-/); return { n: tex(m[0].trim()), u: m[1] ? tex(m[1].trim()) : '' }; });
      var exp = (st.v.experimento || '').trim();
      var o = [
         '% ============ DATOS DEL INFORME: complete aquí ============',
         '\\newcommand{\\titulo}{' + v('titulo', T('Title of your report', 'Título de tu informe')) + '}',
         '\\newcommand{\\autores}{' + v('autores', 'Nombre Apellido, Nombre Apellido y Nombre Apellido') + '}',
         '\\newcommand{\\curso}{' + tex(CURSOS[+st.v.curso || 0][0]) + '}',
         '\\newcommand{\\seccion}{' + v('seccion', '000') + '}',
         '\\newcommand{\\experimento}{' + v('numero', '1') + '}',
         '\\newcommand{\\instructor}{' + v('instructor', 'Nombre del instructor') + '}',
         '\\newcommand{\\entidad}{Departamento de Física, Universidad de Puerto Rico, Recinto Universitario de Mayagüez}',
         '\\newcommand{\\fecha}{' + v('fecha', 'día de mes de año') + '}      % fecha en que se hizo el experimento',
         '\\newcommand{\\entrega}{día de mes de año}    % fecha de entrega',
         '\\newcommand{\\claves}{' + (exp ? tex(exp) + ', ' : '') + 'palabra clave, palabra clave}',
         '% Resumen: 8 a 10 líneas, en pasado. Escríbelo al final (TutorIA, paso 6).',
         '\\newcommand{\\resumen}{Escribe aquí el resumen cuando termines el informe.}',
         '% ===========================================================',
         '',
         '% ---- Tabla de datos: pégala en la sección «Datos y cómputos» ----',
         '\\begin{table}[htbp]\\centering',
         '\\caption{' + (exp ? 'Datos del experimento de ' + tex(exp) + '.' : 'Describe en una frase qué contiene la tabla.') + '}\\label{tab:datos}',
         '\\small',
         '\\begin{tabular}{' + nom.map(function () { return 'c'; }).join('') + '}',
         '\\toprule',
         nom.map(function (c) { return c.n; }).join(' & ') + '\\\\',
         nom.map(function (c) { return c.u ? '$\\pm$' + c.u : ''; }).join(' & ') + '\\\\',
         '\\midrule'
      ];
      for (var i = 0; i < n; i++) o.push(nom.map(function () { return '   '; }).join('&') + '\\\\');
      o.push('\\bottomrule', '\\end{tabular}', '\\end{table}', '');
      return o.join('\n');
   }
   function pintaEsq(foco) {
      if (!esq) return;
      var l = L();
      esq.innerHTML = '<div class="tu-fields">' + Object.keys(E).map(function (k) {
         var f = E[k], id = 'inf-e-' + k, v = st.v['e-' + k] || '';
         return '<div class="tu-field' + (f.w ? ' tu-wide' : '') + '"><label for="' + id + '">' + esc(f.l[l]) + '</label><input id="' + id + '" data-e="' + k + '" type="' + (k === 'filas' ? 'number" min="1" max="30' : 'text') + '" value="' + esc(v) + '" placeholder="' + esc(T('e.g. ', 'p. ej., ') + f.p[l]) + '"></div>';
      }).join('') + '</div>' +
         '<p class="inf-sub">' + esc(T('The course and the experiment come from the fields above. Replace the DATOS block of the template with the first part, and paste the table into “Datos y cómputos”.', 'El laboratorio y el experimento salen de los campos de arriba. Reemplaza el bloque DATOS de la plantilla con la primera parte y pega la tabla en «Datos y cómputos».')) + '</p>' +
         '<pre class="tu-out inf-tex"></pre>' +
         '<div class="tu-actions"><button type="button" class="pub-btn" data-copy-tex>' + esc(T('Copy LaTeX', 'Copiar LaTeX')) + '</button>' +
         '<button type="button" class="pub-btn ghost" data-bajar>' + esc(T('Download datos-informe.tex', 'Descargar datos-informe.tex')) + '</button>' +
         '<a class="tu-clear" href="informes-latex.html#plantillas">' + esc(T('Open a template in Overleaf', 'Abrir una plantilla en Overleaf')) + '</a><span class="tu-status" role="status"></span></div>';
      esq.querySelector('.inf-tex').textContent = armaTex();
      if (foco) { var b = esq.querySelector(foco); if (b) b.focus(); }
   }
   if (esq) {
      esq.addEventListener('input', function (e) {
         var k = e.target.getAttribute('data-e'); if (!k) return;
         st.v['e-' + k] = e.target.value; save(); esq.querySelector('.inf-tex').textContent = armaTex();
      });
      esq.addEventListener('click', function (e) {
         var b = e.target.closest('button'); if (!b) return;
         if (b.hasAttribute('data-copy-tex')) copia(armaTex(), esq.querySelector('.tu-status'));
         if (b.hasAttribute('data-bajar')) {
            var a = document.createElement('a'), u = URL.createObjectURL(new Blob([armaTex()], { type: 'text/x-tex;charset=utf-8' }));
            a.href = u; a.download = 'datos-informe.tex'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
         }
      });
   }

   /* ---------- declaración de uso de IA ---------- */
   var dec = document.getElementById('inf-declara');
   function pintaDec() {
      if (!dec) return;
      var ia = (st.v.ia || '').trim() || T('[AI tool]', '[herramienta de IA]');
      var t = T('Use of AI: I used ' + ia + ' as a tutor to ask me questions and to point out problems in my writing. The data, calculations, analysis and text of this report are my own.',
         'Uso de IA: usé ' + ia + ' como tutor para hacerme preguntas y señalar problemas en mi redacción. Los datos, los cálculos, el análisis y el texto de este informe son míos.');
      dec.innerHTML = '<div class="tu-fields"><div class="tu-field tu-wide">' + '<label for="inf-ia">' + esc(F.ia.l[L()]) + '</label><input id="inf-ia" data-ia type="text" value="' + esc(st.v.ia || '') + '" placeholder="' + esc(T('e.g. ', 'p. ej., ') + F.ia.p[L()]) + '"></div></div>' +
         '<p class="tu-out inf-dec">' + esc(t) + '</p><div class="tu-actions"><button type="button" class="pub-btn ghost" data-copy-dec>' + esc(T('Copy the statement', 'Copiar la declaración')) + '</button><span class="tu-status" role="status"></span></div>';
   }
   if (dec) {
      dec.addEventListener('input', function (e) {
         if (!e.target.hasAttribute('data-ia')) return;
         st.v.ia = e.target.value; save();
         var p = dec.querySelector('.inf-dec'), ia = st.v.ia.trim() || T('[AI tool]', '[herramienta de IA]');
         p.textContent = T('Use of AI: I used ' + ia + ' as a tutor to ask me questions and to point out problems in my writing. The data, calculations, analysis and text of this report are my own.',
            'Uso de IA: usé ' + ia + ' como tutor para hacerme preguntas y señalar problemas en mi redacción. Los datos, los cálculos, el análisis y el texto de este informe son míos.');
      });
      dec.addEventListener('click', function (e) {
         if (e.target.closest('[data-copy-dec]')) copia(dec.querySelector('.inf-dec').textContent, dec.querySelector('.tu-status'));
      });
   }

   /* ---------- borrar todo lo del informe ---------- */
   var bor = document.getElementById('inf-borrar');
   if (bor) bor.addEventListener('click', function () {
      if (!confirm(T('Erase everything you typed for this report and the progress?', '¿Borrar todo lo que escribiste para este informe y el avance?'))) return;
      st = { v: {}, hecho: [], paso: 0 }; save(); todo();
   });

   function todo() { pinta(); pintaEsq(); pintaDec(); }
   if (I) I.onChange(todo);
   todo();
})();
