/* Profesores particulares que se muestran en profesores.html.
   Lo que va después del signo "=" es JSON: comillas dobles y sin comas sobrantes.
   El primero de la lista recibe las solicitudes de registro.
   whatsapp: con código de país (ej. "+1 787 000 0000"); vacío = no se muestra el botón.
   "oculto": true = la ficha no se muestra en la página (quitar la línea para volver a mostrarla).
   Para añadir una ficha recibida: node herramientas/agregar-profesor.js ficha.json */
window.NW_PROFESORES = [
  {
    "oculto": true,
    "nombre": "Frank Rafael Sánchez Monteza",
    "detalle": "Estudiante de Maestría en Ciencias Físicas, UPR Mayagüez",
    "detalleEn": "Master's student in Physical Sciences, UPR Mayagüez",
    "cursos": [
      "general",
      "laboratorios"
    ],
    "otros": "",
    "modalidad": "",
    "correo": "frank.sanchez@upr.edu",
    "whatsapp": "+1 787 312 7176",
    "foto": "images/profesores/frank-sanchez.jpg"
  }
];
