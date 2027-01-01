/* TutorIA: prompts para llenar y copiar. Los campos se comparten entre prompts y se guardan en el navegador. */
(function () {
   'use strict';
   if (!document.getElementById('prompts') && !document.getElementById('tu-plan-builder')) return;
   var I = window.frsmI18n, T = function (en, es) { return I ? I.t(en, es) : es; };
   var KEY = 'newtonia-tutoria', SITE = 'https://ckimper.github.io/newtonia/cursos.html';

   /* campos: [es, en] para etiqueta y ejemplo; vacio: texto que va si se deja en blanco */
   var F = {
      curso: { l: ['Curso de Newtonia', 'Newtonia course'], sel: [['Física General', 'General Physics'], ['Física', 'Physics']] },
      nombre: { l: ['Tu curso', 'Your course'], p: ['Física I, FISI 3171', 'Physics I, FISI 3171'] },
      tema: { l: ['Tema', 'Topic'], p: ['la segunda ley de Newton', 'Newton’s second law'] },
      temas: { l: ['Temas', 'Topics'], p: ['cinemática, leyes de Newton y energía', 'kinematics, Newton’s laws and energy'] },
      ecuacion: { l: ['Ecuación', 'Equation'], p: ['v² = v₀² + 2aΔx', 'v² = v₀² + 2aΔx'] },
      enunciado: { l: ['Enunciado del problema', 'Problem statement'], p: ['Pégalo aquí o déjalo en blanco y adjunta una foto', 'Paste it here, or leave it blank and attach a photo'], area: 1, vacio: ['(va en la foto adjunta)', '(in the attached photo)'] },
      intento: { l: ['Tu intento', 'Your attempt'], p: ['Lo que llevas, aunque esté incompleto, o adjunta una foto', 'What you have so far, even if incomplete, or attach a photo'], area: 1, vacio: ['(va en la foto adjunta)', '(in the attached photo)'] },
      resultado: { l: ['Tu resultado', 'Your result'], p: ['a = 2.4 m/s²', 'a = 2.4 m/s²'] },
      explicacion: { l: ['Tu explicación', 'Your explanation'], p: ['Explícalo con tus palabras, sin mirar las notas', 'Explain it in your own words, without looking at your notes'], area: 1 },
      fecha: { l: ['Fecha del examen', 'Exam date'], p: ['el jueves 12 de marzo', 'Thursday, March 12'] },
      examenes: { l: ['Fechas de los exámenes', 'Exam dates'], p: ['3 parciales: 20 feb, 26 mar y 30 abr; final el 15 may', '3 midterms: Feb 20, Mar 26 and Apr 30; final on May 15'] },
      horas: { l: ['Tiempo para estudiar', 'Study time'], p: ['6 horas por semana', '6 hours a week'] },
      dificultad: { l: ['Lo que más te cuesta', 'What you find hardest'], p: ['plantear las ecuaciones de un problema', 'setting up the equations of a problem'] },
      libro: { l: ['Libro de texto', 'Textbook'], p: ['Serway y Jewett, Física para ciencias e ingeniería, 10.ª ed.', 'Serway and Jewett, Physics for Scientists and Engineers, 10th ed.'] },
      prontuario: { l: ['Prontuario', 'Syllabus'], p: ['Pégalo aquí, o déjalo en blanco y adjunta el PDF en el chat', 'Paste it here, or leave it blank and attach the PDF in the chat'], area: 1, vacio: ['(lo adjunto como archivo)', '(attached as a file)'] },
      experimento: { l: ['Experimento', 'Experiment'], p: ['el péndulo simple', 'the simple pendulum'] },
      datos: { l: ['Tus datos', 'Your data'], p: ['L = 0.500 ± 0.001 m; T = 1.42 ± 0.02 s', 'L = 0.500 ± 0.001 m; T = 1.42 ± 0.02 s'], area: 1 },
      magnitud: { l: ['Magnitud que calculas', 'Quantity you calculate'], p: ['g', 'g'] },
      seccion: { l: ['Sección del informe', 'Report section'], sel: [['resultados', 'results'], ['discusión', 'discussion'], ['conclusión', 'conclusion'], ['resumen', 'abstract'], ['introducción', 'introduction']] },
      texto: { l: ['Tu texto', 'Your text'], p: ['Pega la sección', 'Paste the section'], area: 1 }
   };

   var G = [
      ['metodos', 'Métodos', 'Methods'], ['entender', 'Entender y practicar', 'Understand and practice'], ['examen', 'Examen y laboratorio', 'Exams and lab'], ['plan', 'Planificar', 'Plan']];

   /* cada prompt: grupo, título [es, en], para qué [es, en], texto [es, en] con {campos} */
   var P = {
      explica: ['entender', ['Explícame un concepto', 'Explain a concept'], ['Una explicación corta y una pregunta para comprobar.', 'A short explanation and a question to check.'],
         ['Actúa como mi tutor de {curso}. Explícame {tema} en un máximo de 150 palabras, con un ejemplo de la vida diaria. Después hazme una pregunta para comprobar que lo entendí y espera mi respuesta. No sigas hasta que conteste.',
          'Act as my {curso} tutor. Explain {tema} in at most 150 words, with an everyday example. Then ask me one question to check that I understood, and wait for my answer. Don’t go on until I reply.']],
      condiciones: ['entender', ['Cuándo vale una ecuación', 'When an equation applies'], ['Símbolos, unidades y condiciones de una ecuación.', 'Symbols, units and conditions of an equation.'],
         ['Estoy estudiando {tema} en {curso}. Para la ecuación {ecuacion}: dime qué representa cada símbolo y sus unidades del SI, qué condiciones deben cumplirse para usarla y un caso en que NO vale, explicando por qué. Sé breve.',
          'I’m studying {tema} in {curso}. For the equation {ecuacion}: tell me what each symbol means and its SI units, which conditions must hold to use it, and one case where it does NOT apply, explaining why. Keep it short.']],
      feynman: ['metodos', ['Revisa mi explicación', 'Check my explanation'], ['Tú explicas; la IA busca los huecos.', 'You explain; the AI finds the gaps.'],
         ['Te voy a explicar {tema} con mis palabras, como se lo explicaría a un compañero. Actúa como un estudiante curioso de {curso}: señala lo que esté incompleto o mal dicho y hazme una pregunta a la vez sobre esos huecos. No me des la explicación correcta hasta que lo intente otra vez.\n\nMi explicación: {explicacion}',
          'I’m going to explain {tema} in my own words, as I would to a classmate. Act as a curious {curso} student: point out what is incomplete or wrong and ask me one question at a time about those gaps. Don’t give me the correct explanation until I try again.\n\nMy explanation: {explicacion}']],
      tutor: ['metodos', ['Tutor paso a paso', 'Step-by-step tutor'], ['Te guía sin darte la solución.', 'Guides you without giving the solution.'],
         ['Actúa como tutor de {curso}. Quiero aprender a resolver este problema, no la respuesta. Reglas:\n1. No me des la solución completa ni el resultado final.\n2. Avanza un paso a la vez y, antes de cada paso, pregúntame qué haría yo.\n3. Si me equivoco, dame una pista corta y deja que lo intente otra vez.\n4. Si te pido la respuesta, recuérdame estas reglas.\nEmpieza preguntándome qué datos y qué incógnita identifico.\n\nProblema: {enunciado}',
          'Act as a {curso} tutor. I want to learn how to solve this problem, not get the answer. Rules:\n1. Don’t give me the full solution or the final result.\n2. Go one step at a time and, before each step, ask me what I would do.\n3. If I make a mistake, give me a short hint and let me try again.\n4. If I ask for the answer, remind me of these rules.\nStart by asking me which data and which unknown I see.\n\nProblem: {enunciado}']],
      pista: ['metodos', ['Solo una pista', 'Just one hint'], ['Para cuando llevas un rato atascado.', 'For when you have been stuck a while.'],
         ['Estoy atascado en este problema de {tema}. Dame UNA pista corta, de una o dos frases, que me ayude a dar el siguiente paso. No hagas cálculos ni me des el resultado.\n\nProblema: {enunciado}\n\nLo que llevo: {intento}',
          'I’m stuck on this {tema} problem. Give me ONE short hint, one or two sentences, that helps me take the next step. Don’t do any calculations or give me the result.\n\nProblem: {enunciado}\n\nWhat I have so far: {intento}']],
      revisa: ['metodos', ['Revisa mi solución', 'Check my solution'], ['Encuentra el primer error sin corregirlo.', 'Finds the first mistake without fixing it.'],
         ['Revisa mi solución. Dime solo en qué línea está el PRIMER error y de qué tipo es (concepto, signo, unidades, álgebra o aritmética), sin corregirlo. Si no hay errores, dime cómo puedo comprobar el resultado yo mismo.\n\nProblema: {enunciado}\n\nMi solución: {intento}',
          'Check my solution. Tell me only which line has the FIRST mistake and what kind it is (concept, sign, units, algebra or arithmetic), without fixing it. If there are no mistakes, tell me how I can check the result myself.\n\nProblem: {enunciado}\n\nMy solution: {intento}']],
      verifica: ['metodos', ['Comprueba con física', 'Check with physics'], ['Unidades, casos límite y orden de magnitud.', 'Units, limiting cases and order of magnitude.'],
         ['Obtuve {resultado} en este problema. No me digas si es correcto. Guíame para comprobarlo yo con: análisis de unidades, casos límite (qué pasa si una variable tiende a 0 o a infinito) y si el orden de magnitud es razonable.\n\nProblema: {enunciado}',
          'I got {resultado} for this problem. Don’t tell me whether it is correct. Guide me to check it myself with: unit analysis, limiting cases (what happens if a variable goes to 0 or to infinity) and whether the order of magnitude makes sense.\n\nProblem: {enunciado}']],
      quiz: ['metodos', ['Hazme preguntas', 'Quiz me'], ['Cinco preguntas, una a la vez.', 'Five questions, one at a time.'],
         ['Hazme un quiz de {tema} para {curso}: 5 preguntas, UNA a la vez, de menor a mayor dificultad, mezclando conceptuales y numéricas. Espera mi respuesta antes de seguir. Después de cada respuesta dime si es correcta y explica el error en dos frases. Al final, dime qué debo repasar.',
          'Give me a {tema} quiz for {curso}: 5 questions, ONE at a time, from easier to harder, mixing conceptual and numerical ones. Wait for my answer before going on. After each answer tell me whether it is right and explain the mistake in two sentences. At the end, tell me what to review.']],
      variantes: ['metodos', ['Problemas parecidos', 'Similar problems'], ['Tres variantes de un problema que ya resolviste.', 'Three variations of a problem you already solved.'],
         ['Ya resolví este problema: {enunciado}\n\nCrea 3 variantes: una con otros datos, una que pregunte otra incógnita y una con otra situación física que use la misma idea. Dame solo los enunciados; pon las respuestas numéricas al final, después de la palabra RESPUESTAS, para comprobar las mías.',
          'I already solved this problem: {enunciado}\n\nCreate 3 variations: one with other data, one that asks for another unknown and one with a different physical situation that uses the same idea. Give me only the statements; put the numerical answers at the end, after the word ANSWERS, so I can check mine.']],
      mezcla: ['entender', ['Práctica mezclada', 'Mixed practice'], ['Aprende a reconocer qué método usar.', 'Learn to recognize which method to use.'],
         ['Dame 6 problemas cortos mezclados de estos temas de {curso}: {temas}. No me digas de qué tema es cada uno. Para cada uno, primero te digo qué principio usaría y por qué; después lo resuelvo. Corrígeme solo después de cada intento.',
          'Give me 6 short mixed problems from these {curso} topics: {temas}. Don’t tell me which topic each one is from. For each one, I first tell you which principle I would use and why; then I solve it. Correct me only after each attempt.']],
      errores: ['entender', ['Errores comunes', 'Common mistakes'], ['Descubre si cometes los errores típicos.', 'Find out whether you make the usual mistakes.'],
         ['¿Cuáles son los 5 errores más comunes de los estudiantes de {curso} en {tema}? Para cada uno, hazme una pregunta corta que muestre si yo lo cometo. Espera mis respuestas antes de explicar.',
          'What are the 5 most common student mistakes in {tema} in {curso}? For each one, ask me a short question that shows whether I make it. Wait for my answers before explaining.']],
      examen: ['examen', ['Plan hasta el examen', 'Plan until the exam'], ['Repaso espaciado día por día.', 'Day-by-day spaced review.'],
         ['Tengo examen de {curso} {fecha} sobre: {temas}. Puedo estudiar {horas}. Haz un plan día por día con práctica de recuperación (preguntas sin mirar las notas) y repaso espaciado: cada tema debe volver a los 1, 3 y 7 días. Para cada día indica qué PDF de Newtonia uso: Teoría, Básicos, Práctica o Respuestas (para corregir). Deja el último día para un simulacro de examen.',
          'I have a {curso} exam on {fecha} covering: {temas}. I can study {horas}. Make a day-by-day plan with retrieval practice (questions without looking at notes) and spaced review: each topic must come back after 1, 3 and 7 days. For each day say which Newtonia PDF I use: Theory, Basics, Practice or Answers (to check). Leave the last day for a mock exam.']],
      formulas: ['examen', ['Hoja de fórmulas', 'Formula sheet'], ['Cada fórmula con sus condiciones.', 'Each formula with its conditions.'],
         ['Haz una hoja de fórmulas de {temas} para {curso}. Para cada fórmula: qué significa cada símbolo, sus unidades del SI y cuándo vale. Máximo una página. Marca con ⚠ las que se confunden con frecuencia. Después hazme 3 preguntas para ver si sé cuál usar.',
          'Make a formula sheet for {temas} in {curso}. For each formula: what each symbol means, its SI units and when it applies. One page at most. Mark with ⚠ the ones that are often confused. Then ask me 3 questions to see whether I know which one to use.']],
      prelab: ['metodos', ['Pre-lab', 'Pre-lab'], ['Llega al laboratorio sabiendo qué vas a medir.', 'Arrive at the lab knowing what you will measure.'],
         ['Voy a hacer el laboratorio de {experimento} ({curso}). Hazme 5 preguntas de preparación, una a la vez: el objetivo, la ecuación que se pone a prueba, qué voy a medir y con qué instrumento, las fuentes de error y qué gráfica debería salir. Corrígeme después de cada respuesta.',
          'I’m about to do the {experimento} lab ({curso}). Ask me 5 preparation questions, one at a time: the goal, the equation being tested, what I will measure and with which instrument, the sources of error and which graph I should get. Correct me after each answer.']],
      incertidumbre: ['examen', ['Propagación de incertidumbre', 'Uncertainty propagation'], ['Te guía; las cuentas las haces tú.', 'It guides you; you do the arithmetic.'],
         ['En el laboratorio de {experimento} medí: {datos}\n\nGuíame paso a paso para propagar la incertidumbre hasta {magnitud}, sin hacer las cuentas por mí: dime qué fórmula de propagación uso y déjame calcular cada término. Al final revisa mi resultado y cómo lo redondeo.',
          'In the {experimento} lab I measured: {datos}\n\nGuide me step by step to propagate the uncertainty to {magnitud}, without doing the arithmetic for me: tell me which propagation formula to use and let me calculate each term. At the end, check my result and how I round it.']],
      plan: ['plan', ['Plan del curso', 'Course plan'], ['Con tu prontuario, tu libro y el índice de Newtonia.', 'With your syllabus, your textbook and the Newtonia index.'],
         ['Actúa como asesor académico y tutor de física. Este semestre tomo {nombre}.\n\nMi información:\n- Prontuario: {prontuario}\n- Libro de texto: {libro}\n- Exámenes: {examenes}\n- Tiempo para estudiar: {horas}\n- Lo que más me cuesta: {dificultad}\n\nCon esa información:\n1. Resume qué se evalúa y cuánto vale cada parte.\n2. Haz un plan semana por semana que siga el prontuario, con repaso espaciado antes de cada examen.\n3. Para cada tema del prontuario, dime qué lección de Newtonia le corresponde (el índice va abajo). Cada lección tiene cuatro PDF: Teoría, Básicos (ejercicios con fórmulas), Práctica (20 problemas) y Respuestas. Dime en qué orden usarlos.\n4. Señala los temas del prontuario que no estén en Newtonia.\n5. Dame consejos para estudiar con mi libro: qué leer antes de cada clase y qué tipo de problemas del final del capítulo hacer.\n6. Recomienda material complementario gratuito y legal (por ejemplo OpenStax, MIT OpenCourseWare o las simulaciones PhET) para lo que más me cuesta.\n\nNo inventes datos del prontuario: si algo no está, pregúntame.{indice}',
          'Act as an academic advisor and physics tutor. This semester I’m taking {nombre}.\n\nMy information:\n- Syllabus: {prontuario}\n- Textbook: {libro}\n- Exams: {examenes}\n- Study time: {horas}\n- What I find hardest: {dificultad}\n\nWith that information:\n1. Summarize what is graded and how much each part is worth.\n2. Make a week-by-week plan that follows the syllabus, with spaced review before each exam.\n3. For each syllabus topic, tell me which Newtonia lesson matches it (the index is below). Each lesson has four PDFs: Theory, Basics (exercises with formulas), Practice (20 problems) and Answers. Tell me in which order to use them.\n4. Point out syllabus topics that are not in Newtonia.\n5. Give me tips for studying with my textbook: what to read before each class and which kind of end-of-chapter problems to do.\n6. Recommend free and legal extra material (for example OpenStax, MIT OpenCourseWare or the PhET simulations) for what I find hardest.\n\nDon’t make up syllabus details: if something is missing, ask me.{indice}']]
   };

   var vals = {}, indice = { ing: null, fis: null }, conIndice = true;
   try { vals = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
   if (vals.curso == null) vals.curso = document.documentElement.getAttribute('data-ver') === 'fis' ? 1 : 0;
   var save = function () { try { localStorage.setItem(KEY, JSON.stringify(vals)); } catch (e) {} };
   var L = function () { return I && I.lang === 'en' ? 1 : 0; };
   var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
   var campos = function (id) { var t = P[id][3][0], out = [], m, re = /\{(\w+)\}/g; while ((m = re.exec(t))) if (F[m[1]] && out.indexOf(m[1]) < 0) out.push(m[1]); return out; };
   var valor = function (k) {
      var f = F[k], v = vals[k];
      if (f.sel) return f.sel[+v || 0][L()];
      return v && String(v).trim() ? String(v).trim() : null;
   };
   var ver = function () { return +vals.curso === 1 ? 'fis' : 'ing'; };

   /* índice de Newtonia, leído de cursos.html */
   function cargaIndice(v, listo) {
      if (indice[v]) return listo();
      fetch('cursos.html').then(function (r) { return r.text(); }).then(function (h) {
         var d = new DOMParser().parseFromString(h, 'text/html'), es = [], en = [], n = 0;
         d.querySelectorAll('details.nw-area[id^="' + (v === 'fis' ? 'f' : 'i') + '"]').forEach(function (a) {
            var h2 = a.querySelector('h2'); es.push('\n' + h2.textContent.trim()); en.push('\n' + (h2.getAttribute('data-en') || h2.textContent).trim());
            a.querySelectorAll('li').forEach(function (li) {
               var t = li.querySelector('.nw-l > span'), s = li.querySelector('small'), p = li.querySelector('.nw-pdfs'); if (!t) return; n++;
               var cod = p ? p.getAttribute('data-pdf') + ' ' : '', src = s ? ' [' + s.textContent.trim() + ']' : '';
               es.push('- ' + cod + t.textContent.trim() + src); en.push('- ' + cod + (t.getAttribute('data-en') || t.textContent).trim() + src);
            });
         });
         indice[v] = { es: es.join('\n'), en: en.join('\n'), n: n };
         listo();
      }).catch(function () { indice[v] = { es: '', en: '', n: 0, error: 1 }; listo(); });
   }

   /* orden de la lista y los ocho métodos: animación, descripción y qué PDF de Newtonia usar */
   var ORDEN = ['pista', 'tutor', 'revisa', 'feynman', 'quiz', 'variantes', 'verifica', 'prelab', 'explica', 'condiciones', 'mezcla', 'errores', 'examen', 'formulas', 'incertidumbre', 'plan'];
   var M = {
      pista: { s: 'tutor-intenta', f: 8, at: 40, t: ['Intenta primero', 'Try first'], d: ['Trabaja de 10 a 15 minutos solo antes de preguntar. Batallar un poco es lo que hace que se quede.', 'Work 10 to 15 minutes on your own before asking. Struggling a bit is what makes it stick.'], c: ['el PDF de Básicos, sin IA.', 'the Basics PDF, no AI.'] },
      tutor: { s: 'tutor-pasos', f: 8, at: 50, t: ['Paso a paso', 'Step by step'], d: ['La IA te pregunta qué harías y avanza un paso a la vez, nunca al resultado.', 'The AI asks what you would do and moves one step at a time, never to the result.'], c: ['los problemas de Práctica.', 'the problems in Practice.'] },
      revisa: { s: 'tutor-revisa', f: 8, at: 40, t: ['Revisa mi solución', 'Check my solution'], d: ['Envía una foto de tu procedimiento. La IA señala el primer error y no lo corrige.', 'Send a photo of your work. The AI points to the first mistake and does not fix it.'], c: ['compara antes con Respuestas.', 'compare first with Answers.'] },
      feynman: { s: 'tutor-explica', f: 6, at: 44, t: ['Explícalo tú', 'Explain it yourself'], d: ['Explica la idea con tus palabras. La IA hace de compañero curioso y encuentra los huecos.', 'Explain the idea in your own words. The AI plays a curious classmate and finds the gaps.'], c: ['las ideas clave de Teoría.', 'the key ideas in Theory.'] },
      quiz: { s: 'tutor-quiz', f: 8, at: 62, t: ['Hazme preguntas', 'Quiz me'], d: ['Recordar sin mirar enseña más que releer. Una pregunta a la vez, y otra vez a los 1, 3 y 7 días.', 'Remembering without looking teaches more than rereading. One question at a time, and again after 1, 3 and 7 days.'], c: ['cierra la Teoría antes de empezar.', 'close the Theory before you start.'] },
      variantes: { s: 'tutor-variantes', f: 8, at: 60, t: ['Variantes', 'Variations'], d: ['La misma idea con otros datos u otra incógnita. Mezclar temas te enseña a elegir el método.', 'The same idea with other data or another unknown. Mixing topics teaches you to pick the method.'], c: ['un problema de Práctica que ya resolviste.', 'a Practice problem you already solved.'] },
      verifica: { s: 'tutor-unidades', f: 6, at: 46, t: ['Comprueba con física', 'Check with physics'], d: ['Unidades, casos límite y orden de magnitud. La IA se equivoca en signos y cuentas; la física lo detecta.', 'Units, limiting cases and order of magnitude. The AI gets signs and arithmetic wrong; physics catches it.'], c: ['la tabla de unidades de Teoría.', 'the units table in Theory.'] },
      prelab: { s: 'tutor-lab', f: 8, at: 56, t: ['Prepara el laboratorio', 'Prepare the lab'], d: ['Preguntas de pre-lab antes de llegar. Para el informe, usa la pestaña Escribir informe.', 'Pre-lab questions before you arrive. For the report, use the Write the report tab.'], c: ['la guía de cada experimento.', 'the guide for each experiment.'] }
   };


   /* en móvil la lista se desplaza de lado: deja visible el elemento activo */
   function alActivo(box) { var l = box.querySelector('.tu-list'), b = l && l.querySelector('[aria-pressed="true"]'); if (l && b && l.scrollWidth > l.clientWidth) l.scrollLeft = b.parentNode.offsetLeft - l.offsetLeft - 8; }

   /* ---------- un generador: en Estudiar (grupos de prompts) y en Planificar (solo el plan) ---------- */
   function crea(box, grupos, inicial) {
      var cur = inicial, solo = grupos.length === 1 && ids(grupos[0]).length === 1;
      function ids(g) { return ORDEN.filter(function (id) { return P[id][0] === g; }); }

      /* arma el texto: html para la vista previa y texto plano para copiar */
      function arma() {
         var t = P[cur][3][L()], html = '', txt = '';
         t.split(/(\{\w+\})/).forEach(function (pz) {
            var m = /^\{(\w+)\}$/.exec(pz);
            if (!m) { html += esc(pz); txt += pz; return; }
            var k = m[1];
            if (k === 'indice') {
               if (!conIndice) return;
               var ix = indice[ver()], cab = '\n\n' + T('Newtonia index (' + F.curso.sel[+vals.curso || 0][1] + ', ' + SITE + '). Lesson code, title and, in brackets, the section of the reference book:', 'Índice de Newtonia (' + F.curso.sel[+vals.curso || 0][0] + ', ' + SITE + '). Código de la lección, título y, entre corchetes, la sección del libro de referencia:');
               if (!ix) { html += '<span class="tu-wait">' + esc(T('\n\n(loading the Newtonia index…)', '\n\n(cargando el índice de Newtonia…)')) + '</span>'; return; }
               if (ix.error) { html += '<span class="tu-wait">' + esc(T('\n\n(the index could not be loaded)', '\n\n(no se pudo cargar el índice)')) + '</span>'; return; }
               html += esc(cab) + '<mark class="tu-ix">' + esc(T(ix.n + ' lessons, added when you copy', ix.n + ' lecciones, se añaden al copiar')) + '</mark>';
               txt += cab + '\n' + ix[L() ? 'en' : 'es'];
               return;
            }
            var v = valor(k), f = F[k];
            if (v) { html += '<mark>' + esc(v) + '</mark>'; txt += v; }
            else if (f.vacio) { html += '<mark class="tu-off">' + esc(f.vacio[L()]) + '</mark>'; txt += f.vacio[L()]; }
            else { var e = '[' + f.l[L()].toLowerCase() + ']'; html += '<mark class="tu-off">' + esc(e) + '</mark>'; txt += e; }
         });
         return { html: html, txt: txt };
      }

      function campo(k) {
         var f = F[k], id = box.id + '-' + k, lab = '<label for="' + id + '">' + esc(f.l[L()]) + '</label>', v = vals[k] == null ? '' : vals[k];
         if (f.sel) return '<div class="tu-field">' + lab + '<select id="' + id + '" data-k="' + k + '">' + f.sel.map(function (o, i) { return '<option value="' + i + '"' + (+v === i ? ' selected' : '') + '>' + esc(o[L()]) + '</option>'; }).join('') + '</select></div>';
         var ph = ' placeholder="' + esc(T('e.g. ', 'p. ej., ') + f.p[L()]) + '"';
         if (f.area) return '<div class="tu-field tu-wide">' + lab + '<textarea id="' + id + '" data-k="' + k + '" rows="3"' + ph.replace(T('e.g. ', 'p. ej., '), '') + '>' + esc(v) + '</textarea></div>';
         return '<div class="tu-field">' + lab + '<input id="' + id + '" data-k="' + k + '" type="text" value="' + esc(v) + '"' + ph + '></div>';
      }
      var titulo = function (id) { return (M[id] ? M[id].t : P[id][1])[L()]; };

      function pinta(foco) {
         var g = P[cur][0], l = L(), h = '';
         if (grupos.length > 1) h += '<div class="tu-tabs" role="tablist" aria-label="' + esc(T('Kind of prompt', 'Tipo de prompt')) + '">' +
            G.filter(function (x) { return grupos.indexOf(x[0]) >= 0; }).map(function (x) { return '<button type="button" role="tab" data-g="' + x[0] + '" aria-selected="' + (x[0] === g) + '">' + esc(x[l ? 2 : 1]) + '</button>'; }).join('') + '</div>';
         h += '<div class="tu-b-body">';
         if (!solo) h += '<ul class="tu-list">' + ids(g).map(function (id) {
            return '<li><button type="button" data-p="' + id + '" aria-pressed="' + (id === cur) + '"><b>' + esc(titulo(id)) + '</b><span>' + esc(P[id][2][l]) + '</span></button></li>';
         }).join('') + '</ul>';
         h += '<div class="tu-panel" role="' + (grupos.length > 1 ? 'tabpanel' : 'region') + '" aria-label="' + esc(titulo(cur)) + '">';
         var m = M[cur];
         if (m) h += '<div class="tu-metodo nw-entry"><div class="nw-scene nw-still" aria-hidden="true"><div class="nw-px" style="--w:112;--h:72;--f:' + m.f + ';--at:' + m.at + ';background-image:url(animaciones-newton/' + m.s + '-sprites.png)"></div></div>' +
            '<div><h3>' + esc(m.t[l]) + '</h3><p>' + esc(m.d[l]) + '</p><p class="tu-with"><b>' + esc(T('With Newtonia: ', 'Con Newtonia: ')) + '</b>' + esc(m.c[l]) + '</p></div></div>' +
            '<p class="tu-prompt-h">' + esc(T('Prompt: ', 'Prompt: ')) + esc(P[cur][1][l]) + '</p>';
         else if (!solo) h += '<h3>' + esc(P[cur][1][l]) + '</h3>';
         h += '<div class="tu-fields">' + campos(cur).map(campo).join('') + '</div>';
         if (cur === 'plan') h += '<label class="tu-check"><input type="checkbox" data-ix' + (conIndice ? ' checked' : '') + '> ' + esc(T('Add the Newtonia index for the chosen course', 'Añadir el índice de Newtonia del curso elegido')) + '</label>' + campo('curso');
         h += '<p class="tu-out-h">' + esc(T('Your prompt', 'Tu prompt')) + '</p><div class="tu-out" aria-live="polite"></div>' +
            '<div class="tu-actions"><button type="button" class="pub-btn" data-copy>' + esc(T('Copy prompt', 'Copiar prompt')) + '</button>' +
            '<button type="button" class="tu-clear" data-clear>' + esc(T('Clear the fields', 'Borrar los campos')) + '</button><span class="tu-status" role="status"></span></div></div></div>';
         box.innerHTML = h;
         alActivo(box);
         salida();
         if (foco) { var b = box.querySelector(foco); if (b) b.focus(); }
      }
      function salida() {
         if (cur === 'plan' && conIndice && !indice[ver()]) cargaIndice(ver(), salida);
         var o = box.querySelector('.tu-out'); if (o) o.innerHTML = arma().html;
      }

      box.addEventListener('input', function (e) {
         var k = e.target.getAttribute('data-k'); if (!k) return;
         vals[k] = e.target.value; save(); salida();
      });
      box.addEventListener('change', function (e) {
         if (e.target.hasAttribute('data-ix')) { conIndice = e.target.checked; salida(); }
      });
      box.addEventListener('click', function (e) {
         var b = e.target.closest('button'); if (!b) return;
         if (b.hasAttribute('data-g')) { var g = b.getAttribute('data-g'); cur = ids(g)[0]; pinta('[data-g="' + g + '"]'); }
         else if (b.hasAttribute('data-p')) { cur = b.getAttribute('data-p'); pinta('[data-p="' + cur + '"]'); }
         else if (b.hasAttribute('data-clear')) { campos(cur).forEach(function (k) { if (!F[k].sel) delete vals[k]; }); save(); pinta('[data-clear]'); }
         else if (b.hasAttribute('data-copy')) {
            var t = arma().txt, st = box.querySelector('.tu-status'), ok = function () { st.textContent = T('Copied. Paste it into a new chat.', 'Copiado. Pégalo en una conversación nueva.'); setTimeout(function () { st.textContent = ''; }, 4000); };
            var plan = function () { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (x) { st.textContent = T('Select the text and copy it by hand.', 'Selecciona el texto y cópialo a mano.'); } a.remove(); };
            if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, plan); else plan();
         }
      });
      if (I) I.onChange(function () { pinta(); });
      pinta();
   }

   var est = document.getElementById('prompts'), pla = document.getElementById('tu-plan-builder');
   if (est) crea(est, ['metodos', 'entender', 'examen'], 'pista');
   if (pla) crea(pla, ['plan'], 'plan');

   /* ---------- las tres pestañas: Estudiar, Planificar curso, Escribir informe ---------- */
   var TABS = ['estudiar', 'planificar', 'informe'], TK = 'newtonia-tutoria-tab';
   var DE = { metodos: 'estudiar', sesion: 'estudiar', prompts: 'estudiar', plan: 'planificar' };
   var botones = TABS.map(function (t) { return document.getElementById('tab-' + t); });
   if (!botones[0]) return;
   document.documentElement.classList.add('tu-js');
   function abre(t, foco) {
      TABS.forEach(function (x, i) {
         var on = x === t, p = document.getElementById(x);
         botones[i].setAttribute('aria-selected', on); botones[i].tabIndex = on ? 0 : -1;
         p.hidden = !on;
      });
      try { localStorage.setItem(TK, t); } catch (e) {}
      if (foco) botones[TABS.indexOf(t)].focus();
   }
   function desdeHash() {
      var h = location.hash.slice(1), el = h && document.getElementById(h);
      if (!el) return null;
      if (TABS.indexOf(h) >= 0) return h;
      if (DE[h]) return DE[h];
      var p = el.closest('.tu-pane'); return p ? p.id : null;
   }
   botones.forEach(function (b, i) {
      b.addEventListener('click', function () { abre(TABS[i]); history.replaceState(null, '', '#' + TABS[i]); });
      b.addEventListener('keydown', function (e) {
         var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
         e.preventDefault(); var t = TABS[(i + d + 3) % 3]; abre(t, true); history.replaceState(null, '', '#' + t);
      });
   });
   var guardada; try { guardada = localStorage.getItem(TK); } catch (e) {}
   abre(desdeHash() || (TABS.indexOf(guardada) >= 0 ? guardada : 'estudiar'));
   window.addEventListener('hashchange', function () {
      var t = desdeHash(); if (!t) return;
      abre(t); var el = document.getElementById(location.hash.slice(1));
      if (el) el.scrollIntoView();
   });
   /* enlaces internos a otra pestaña (por ejemplo, «Tu informe» desde otra parte de la página) */
   document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a) return;
      var h = a.getAttribute('href').slice(1), t = TABS.indexOf(h) >= 0 ? h : DE[h];
      if (t) abre(t);
   });
   /* al imprimir se ve todo */
   window.addEventListener('beforeprint', function () { TABS.forEach(function (x) { document.getElementById(x).hidden = false; }); });
   window.addEventListener('afterprint', function () { abre(localStorage.getItem(TK) || 'estudiar'); });
})();
