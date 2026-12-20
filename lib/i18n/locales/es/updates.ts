export default {
updates: {
  title: "Novedades",
  lead: "Qué cambió en STRhub: secciones nuevas y versiones de las fuentes de datos que usa el sitio.",
  badge: {
    new: "Nuevo",
    updated: "Actualizado",
  },
  changes: "Ver cambios",
  footerLink: "Novedades",
  entries: {
    "fssg-v7": {
      title: "Datos actualizados a FSSG v7.0 (STRidER)",
      status: "Los datos siguen FSSG v7.0 de STRidER, actualizados el {date}.",
      points: {
        fssg: "Las [páginas de marcador](/catalog) y el [STR Motif Explorer](/tools/str-motif-explorer) usan ahora datos extraídos de FSSG v7.0, la versión vigente de la [Forensic STR Sequence Guide de STRidER](https://strider.online/nomenclature). Los ISFG minimum ranges, las designaciones CE y las plantillas STRNaming de los loci de STRhub son los mismos que en la versión anterior.",
        kits: "Los rangos de kits comerciales que muestran las páginas de marcador (por ejemplo [D13S317](/marker/d13s317)) siguen FSSG v7.0 e incluyen ahora ForenSeq UAS v2.7 y los kits IDseek.",
        variants: "Nuevo en las páginas de marcador: una tabla con las variantes conocidas en cada locus y sus regiones flanqueantes, con frecuencias de gnomAD v4.1.0 por población, tal como figuran en FSSG v7.0. El [STR Motif Explorer](/tools/str-motif-explorer) enlaza a la tabla del marcador elegido.",
        names: "La pestaña Variant Alleles de cada marcador (por ejemplo [CSF1PO](/marker/csf1po)) explica ahora en texto visible cómo generó STRhub los nombres STRNaming de las secuencias de STRbase.",
        strbase: "La copia de STRbase incluida en STRhub se comparó con [STRbase en línea](https://strbase.nist.gov/), registro por registro, y es idéntica. La fecha de la comparación figura debajo de cada tabla de Variant Alleles.",
      },
    },
    verified: {
      title: "STRhub Verified está disponible",
      status: "STRhub Verified está disponible desde el {date}.",
      points: {
        what: "[STRhub Verified](/verified) ejecuta software de análisis de STR en un contenedor, a partir de su repositorio público, y publica un reporte auditable de su instalación y ejecución de punta a punta.",
        how: "Antes de verificar una herramienta, revisá que su documentación cumpla los [requisitos de documentación](/verified/requirements). [Cómo leer un resultado](/verified/how-to-read) explica cada parte del reporte.",
        submit: "Cualquiera puede [enviar una herramienta](/verified/submit). Cuando la verificación automática no puede correr, se puede pedir una verificación manual al equipo de STRhub.",
        scope: "Que un chequeo automático se detenga no significa que la herramienta no funcione. Verified no evalúa la concordancia de genotipos ni es evidencia de aptitud para casuística forense.",
      },
    },
  },
},
} as const
