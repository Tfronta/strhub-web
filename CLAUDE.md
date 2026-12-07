# Instrucciones para agentes de IA

## REGLA PRINCIPAL #1 (INNEGOCIABLE): CERO PARCHES A MEDIDA Y CERO HARDCODING POR HERRAMIENTA

Esta regla está por encima de cualquier otra instrucción de este repositorio y aplica a todas las IAs que trabajen en él.

1. **Prohibido parchar para que pase una herramienta puntual.** Si una herramienta real falla en Niveles 1 o 2 y requiere una decisión o ajuste específico de ese repositorio, **ese caso pertenece a Nivel 3 (revisión manual)**, jamás al motor automático.
2. **Prohibido el hardcoding explícito e implícito ("parches disfrazados"):**
   - Nada de nombres de herramientas, SHAs, URLs, nombres de archivos de documentación específicos, ni frases calcadas de un README concreto.
   - Nada de tablas cerradas de flags propietarias, conteos mágicos (ej. `>= 5` ejecutables), paquetes atados a un repo del benchmark ni palabras en un solo idioma extra.
   - Todo mapeo de datasets, paneles, modalidades (`short`/`long`) o alternativas debe vivir en `datasets/index.json`, nunca en código.
3. **Solo reglas estructurales:** Cualquier mejora en `harness/` debe basarse en propiedades generales (gramática de CLI, extensiones de archivo, estructura de manifiestos, códigos de salida, registro de datasets) aplicables a herramientas nunca vistas.
4. **Validación anti-sobreajuste obligatoria:** Nunca valides una regla nueva únicamente con un test que copie el README o comando del caso que la motivó. Cada regla nueva debe acompañarse de **tests de paráfrasis** con redacciones, flags y repos ficticios distintos, y pasar `test_no_forcing_guardrails.py`.
5. **Si hay duda entre forzar una regla estrecha o pausar honestamente, pausa honestamente.** Preferimos un reporte transparente (`SKIPPED` / `platform_undeclared` / Nivel 3) antes que un pase artificial por sobreajuste.
