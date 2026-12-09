export default {
consent: {
  label: "Consentimiento de analítica",
  body: "Usamos cookies para saber qué partes de STRhub se usan más y así mejorarlo.",
  privacyLink: "Más información",
  accept: "Aceptar",
  decline: "Solo las necesarias",
  close: "Cerrar",
  preferences: "Preferencias de cookies",
},
privacy: {
  title: "Privacidad",
  lead: "Qué mide STRhub, para qué y cómo desactivarlo.",
  updated: "Última actualización: 1 de diciembre de 2026",
  who: {
    heading: "Quién es responsable",
    body: "STRhub es un proyecto de acceso abierto mantenido por Tamara Frontanilla. Para cualquier consulta sobre tus datos, escribinos a",
  },
  measure: {
    heading: "Qué medimos",
    body: "Usamos Google Analytics 4 para entender cómo se usa el sitio: páginas visitadas, qué herramientas y tutoriales se usan (por ejemplo, qué marcador se abre en el Motif Explorer o qué comando del tutorial se copia), el idioma de la interfaz, el tipo de dispositivo y de navegador, y la ubicación aproximada (país y ciudad). Analytics no recoge nombres ni correos. Google trata estos datos, también en Estados Unidos, bajo el Marco de Privacidad de Datos UE-EE. UU.",
  },
  when: {
    heading: "Cuándo guarda cookies Analytics",
    consentRegion: "En el Espacio Económico Europeo, el Reino Unido y Suiza, Google Analytics guarda cookies solo después de que aceptás. Mientras no elijas, o si rechazás, no guarda nada en tu navegador, y Google recibe solo señales sin identificadores que usa para estimar las visitas.",
    elsewhere: "En el resto del mundo, Analytics está activado de entrada. Cualquiera puede activarlo o desactivarlo cuando quiera desde Preferencias de cookies, al pie de cada página.",
  },
  storage: {
    heading: "Qué guarda el sitio en tu navegador",
    name: "Nombre",
    purpose: "Para qué",
    duration: "Duración",
    language: "Recuerda el idioma que elegiste.",
    consent: "Recuerda tu elección sobre Analytics.",
    theme: "Recuerda el modo claro u oscuro.",
    verified: "Guarda un borrador del formulario de STRhub Verified mientras la pestaña está abierta.",
    analytics: "Google Analytics: distingue una visita de otra. Solo con tu consentimiento donde se pide.",
    oneYear: "1 año",
    untilCleared: "Hasta que lo borres",
    untilTabClosed: "Hasta que cierres la pestaña",
    upToTwoYears: "Hasta 2 años",
  },
  videos: {
    heading: "Videos",
    body: "Los videos de los tutoriales vienen de YouTube en modo de privacidad mejorada (youtube-nocookie.com) y se cargan solo cuando apretás play. A partir de ahí rige la política de privacidad de YouTube.",
  },
  hosting: {
    heading: "Alojamiento",
    body: "El sitio funciona en Vercel, que trata datos técnicos como tu dirección IP para servir las páginas y proteger el servicio.",
  },
  services: {
    heading: "Otros servicios que el sitio contacta",
    igv: "El visor IGV carga la referencia GRCh38 desde igv.org y el UCSC Genome Browser cuando cargás las lecturas. Esos servidores ven tu dirección IP y la región que se muestra.",
    articles: "Las imágenes de los artículos las sirve Contentful, que ve tu dirección IP cuando una página las carga.",
  },
  rights: {
    heading: "Tu elección",
    body: "Retirar el consentimiento es tan fácil como darlo: abrí Preferencias de cookies y elegí Solo las necesarias. En la Unión Europea también podés acudir a tu autoridad de protección de datos.",
  },
},
} as const
