import type { VerifiedAssistedAdjustment } from "@/types/verified";

type Lang = "es" | "en" | "pt";

// The STR panel of a registered reference slice (`datasets/index.json`), as
// the harness names it in `Execution on the {panel} STR reference slice`.
const PANEL_PHRASE: Record<string, { es: string; pt: string }> = {
  forensic: { es: "STR forense", pt: "STR forense" },
  medical: { es: "STR médico", pt: "STR médico" },
  y_str: { es: "Y-STR", pt: "Y-STR" },
  default: { es: "STR por defecto", pt: "STR padrão" },
  alternate: { es: "STR alternativo", pt: "STR alternativo" },
};

function panelPhrase(panel: string, lang: "es" | "pt"): string {
  return PANEL_PHRASE[panel]?.[lang] ?? `STR ${panel}`;
}

function modalityWord(modality: string, lang: "es" | "pt"): string {
  if (modality === "long") return lang === "es" ? "largas" : "longas";
  return lang === "es" ? "cortas" : "curtas";
}

function platformLabel(label: string, lang: "es" | "pt"): string {
  return label === "registered" ? "plataforma registrada" : label;
}

/**
 * What a run on a registered dataset showed, as the harness appends it
 * (`_run_outcome_tail`): it exited with an error, it recognized N loci of the
 * panel, or it ran; then whether its output failed the I/O or content check.
 * Null when the tail is not one the harness writes.
 */
function localizeRunOutcomeTail(tail: string, lang: "es" | "pt"): string | null {
  const m = tail.match(
    /^(?:( exited with an error)| recognized (\d+) (locus|loci) of that panel| ran)(?:; its output did not pass the (I\/O|content) check)?$/,
  );
  if (!m) return null;
  let out: string;
  if (m[1]) out = lang === "es" ? " terminó con un error" : " terminou com erro";
  else if (m[2]) out = lang === "es" ? ` reconoció ${m[2]} ${m[3]} de ese panel` : ` reconheceu ${m[2]} ${m[3]} desse painel`;
  else out = lang === "es" ? " se completó" : " foi concluída";
  if (m[4] === "I/O") {
    out += lang === "es"
      ? "; su salida no superó la verificación de E/S (salida esperada)"
      : "; sua saída não passou na verificação de E/S (saída esperada)";
  } else if (m[4] === "content") {
    out += lang === "es"
      ? "; su salida no superó la verificación de contenido (salida verosímil)"
      : "; sua saída não passou na verificação de conteúdo (saída plausível)";
  }
  return out;
}

/**
 * What a retry on a registered alternate dataset showed, as the harness
 * appends it to the adjustment: the loci it recognized (against the loci of
 * the first run, when that run executed), or that it exited with an error.
 */
function localizeRetryResult(tail: string, lang: "es" | "pt"): string | null {
  if (!tail) return "";
  if (tail === "; it exited with an error") return lang === "es" ? "; terminó con un error" : "; terminou com erro";
  const m = tail.match(/^; it recognized (\d+) (locus|loci) of that panel(?:, against (\d+) (locus|loci) on (`[^`]+`))?$/);
  if (!m) return null;
  let out = lang === "es" ? `; reconoció ${m[1]} ${m[2]} de ese panel` : `; reconheceu ${m[1]} ${m[2]} desse painel`;
  if (m[3]) out += lang === "es" ? `, frente a ${m[3]} ${m[4]} en ${m[5]}` : `, contra ${m[3]} ${m[4]} em ${m[5]}`;
  return out;
}

// The harness names the README as the repository calls it (`README.rst`,
// `readme.md`, `docs/README.md`); the patterns below are written against
// `README.md`, so any other README name is matched as `README.md` and put back.
const README_NAME = /(^|[^\w./-])((?:[\w.-]+\/)*readme(?:\.[A-Za-z0-9]+)?)(?![\w/-])/i;

function withReadmeName(fn: (text: string, lang: Lang) => string): (text: string, lang: Lang) => string {
  return (text, lang) => {
    const out = fn(text, lang);
    if (lang === "en" || !text || out !== text) return out;
    const m = text.match(README_NAME);
    if (!m || m[2] === "README.md") return out;
    const name = m[2];
    const canonical = text.split(name).join("README.md");
    const localized = fn(canonical, lang);
    return localized === canonical ? text : localized.split("README.md").join(name);
  };
}

function localizeWhatFailed(text: string, lang: Lang): string {
  if (lang === "en" || !text) return text;

  if (text === "No literally copyable installation code block was admitted from README.md.") {
    return lang === "es"
      ? "No se admitió un bloque de instalación copiable literalmente desde `README.md`."
      : "Nenhum bloco de instalação literalmente copiável foi admitido a partir do `README.md`.";
  }
  if (text === "The documented command passes a multi-sample comma-separated input list.") {
    return lang === "es"
      ? "El comando documentado pasa una lista de múltiples muestras separadas por comas."
      : "O comando documentado passa uma lista de múltiplas amostras separadas por vírgula.";
  }
  if (text === "Repository contains `.gitmodules`, but README.md did not specify `--recursive`.") {
    return lang === "es"
      ? "El repositorio contiene `.gitmodules`, pero `README.md` no especificó `--recursive`."
      : "O repositório contém `.gitmodules`, mas o `README.md` não especificou `--recursive`.";
  }
  if (text === "The documented command writes into a subdirectory that may not exist in a clean checkout.") {
    return lang === "es"
      ? "El comando documentado escribe en un subdirectorio que puede no existir en una descarga limpia."
      : "O comando documentado grava em um subdiretório que pode não existir em um clone limpo.";
  }
  if (
    text ===
    "The documented command reads paths from internal configuration files or custom arguments rather than a standard single-sample CLI flag."
  ) {
    return lang === "es"
      ? "El comando documentado lee rutas desde archivos internos de configuración o argumentos propios en lugar de un parámetro estándar de muestra única."
      : "O comando documentado lê caminhos a partir de arquivos internos de configuração ou argumentos próprios em vez de um parâmetro padrão de amostra única.";
  }

  let m: RegExpMatchArray | null;

  if ((m = text.match(/^Positional read-file argument (`[^`]+`) has no explicit input flag, so the literal profile refused to guess it\.$/))) {
    return lang === "es"
      ? `El argumento posicional de lectura ${m[1]} no tiene un parámetro explícito de entrada, por lo que el perfil literal no lo asumió.`
      : `O argumento posicional de leitura ${m[1]} não possui um parâmetro explícito de entrada, portanto o perfil literal não o presumiu.`;
  }
  if ((m = text.match(/^Read-file argument (`[^`]+`) passed to tool-specific flag (`[^`]+`) is outside the closed literal input-flag table\.$/))) {
    return lang === "es"
      ? `El archivo de entrada ${m[1]} pasado al parámetro propio ${m[2]} está fuera de la tabla cerrada de parámetros literales.`
      : `O arquivo de entrada ${m[1]} passado ao parâmetro específico ${m[2]} está fora da tabela fechada de parâmetros literais.`;
  }
  if ((m = text.match(/^The documented command ends with a variadic ellipsis marker \((`[^`]+`)\)\.$/))) {
    return lang === "es"
      ? `El comando documentado termina con un marcador de puntos suspensivos (${m[1]}).`
      : `O comando documentado termina com um marcador de reticências (${m[1]}).`;
  }
  if ((m = text.match(/^Command paths \((.+)\) prefix the parent folder (`[^`]+`), assuming invocation from one directory above `git clone`\.$/))) {
    return lang === "es"
      ? `Las rutas del comando (${m[1]}) anteponen la carpeta superior ${m[2]}, asumiendo ejecución desde un nivel arriba de \`git clone\`.`
      : `Os caminhos do comando (${m[1]}) incluem a pasta superior ${m[2]}, assumindo execução um nível acima do \`git clone\`.`;
  }
  if ((m = text.match(/^Parameter (`[^`]+`) uses `=`-joined syntax outside the literal flag table\.$/))) {
    return lang === "es"
      ? `El parámetro ${m[1]} usa sintaxis unida con \`=\` fuera de la tabla literal de parámetros.`
      : `O parâmetro ${m[1]} usa sintaxe unida por \`=\` fora da tabela literal de parâmetros.`;
  }
  if ((m = text.match(/^Reference parameter (`[^`]+`) uses `=`-joined syntax outside the literal flag table\.$/))) {
    return lang === "es"
      ? `El parámetro de referencia ${m[1]} usa sintaxis unida con \`=\` fuera de la tabla literal de parámetros.`
      : `O parâmetro de referência ${m[1]} usa sintaxis unida por \`=\` fora da tabela literal de parâmetros.`;
  }
  if ((m = text.match(/^Parameter (`[^`]+`) references an external `\.bed` file (`[^`]+`) not shipped in the commit\.$/))) {
    return lang === "es"
      ? `El parámetro ${m[1]} referencia un archivo externo \`.bed\` (${m[2]}) que no está incluido en el commit.`
      : `O parâmetro ${m[1]} referencia um arquivo externo \`.bed\` (${m[2]}) não incluído no commit.`;
  }
  if ((m = text.match(/^The documented command lists multiple positional sample files \((`[^`]+`)\), which cannot map directly to one single-sample reference slice\.$/))) {
    return lang === "es"
      ? `El comando documentado lista múltiples archivos posicionales de muestra (${m[1]}), que no mapean de forma directa a una única muestra de referencia.`
      : `O comando documentado lista múltiplos arquivos posicionais de amostra (${m[1]}), que não mapeiam diretamente para uma única amostra de referência.`;
  }
  if ((m = text.match(/^Build (?:file\(s\)|step)(?: \((`[^`]+`)\))? clones? public GitHub dependencies via `git@github\.com:` SSH URLs, which fail without a configured SSH key\.$/))) {
    const where = m[1] ? ` (${m[1]})` : "";
    return lang === "es"
      ? `El paso de compilación${where} clona dependencias públicas de GitHub mediante URLs SSH \`git@github.com:\`, que fallan sin clave SSH configurada.`
      : `A etapa de compilação${where} clona dependências públicas do GitHub via URLs SSH \`git@github.com:\`, que falham sem chave SSH configurada.`;
  }
  if ((m = text.match(/^Build failed due to undeclared system packages \((.+)\)\.$/))) {
    return lang === "es"
      ? `La compilación falló por paquetes de sistema no declarados (${m[1]}).`
      : `A compilação falhou devido a pacotes de sistema não declarados (${m[1]}).`;
  }
  if ((m = text.match(/^Conda environment commands installed dependencies without installing the repository's root Python package \((`[^`]+`)\), leaving CLI scripts off `\$PATH`\.$/))) {
    return lang === "es"
      ? `Los comandos de entorno Conda instalaron las dependencias sin instalar el paquete Python raíz del repositorio (${m[1]}), dejando sus scripts fuera de \`$PATH\`.`
      : `Os comandos do ambiente Conda instalaram as dependências sem instalar o pacote Python raiz do repositório (${m[1]}), deixando os scripts fora do \`$PATH\`.`;
  }
  if ((m = text.match(/^Command invokes (`[^`]+`) without `\.\/` or `python3`, and `\.` is not on `\$PATH`\.$/))) {
    return lang === "es"
      ? `El comando invoca ${m[1]} sin \`./\` ni \`python3\`, y el directorio actual no está en \`$PATH\`.`
      : `O comando invoca ${m[1]} sem \`./\` nem \`python3\`, e o diretório atual não está no \`$PATH\`.`;
  }
  if ((m = text.match(/^Command targets nested output path\(s\) (`[^`]+`)\.$/))) {
    return lang === "es"
      ? `El comando escribe en ruta(s) de salida anidada(s) ${m[1]}.`
      : `O comando grava em caminho(s) de saída aninhado(s) ${m[1]}.`;
  }
  if (
    (m = text.match(
      /^Documentation installs from a remote Git URL \((`[^`]+`)\), which can resolve to code different from the audited commit \(([^)]+)\)\.$/,
    ))
  ) {
    return lang === "es"
      ? `La documentación instala desde una URL Git remota (${m[1]}), lo que puede descargar código distinto al commit auditado (${m[2]}).`
      : `A documentação instala a partir de uma URL Git remota (${m[1]}), o que pode resolver para um código diferente do commit auditado (${m[2]}).`;
  }
  if (
    (m = text.match(
      /^Repository documentation takes (`[^`]+`) input without declaring the expected sequencing platform \(Illumina, Oxford Nanopore, or PacBio HiFi\)\.$/,
    ))
  ) {
    return lang === "es"
      ? `La documentación del repositorio pide entrada ${m[1]} sin declarar la plataforma de secuenciación esperada (Illumina, Oxford Nanopore o PacBio HiFi).`
      : `A documentação do repositório pede entrada ${m[1]} sem declarar a plataforma de sequenciamento esperada (Illumina, Oxford Nanopore ou PacBio HiFi).`;
  }
  if (text === "Explicit sequencing platform selection requested for Level 2.") {
    return lang === "es"
      ? "Se solicitó explícitamente una selección de plataforma de secuenciación para el Nivel 2."
      : "Seleção explícita de plataforma de sequenciamento solicitada para o Nível 2.";
  }
  if (text === "Explicit reference dataset selection requested for Stage 2.") {
    return lang === "es"
      ? "Se solicitó explícitamente una selección de dataset de referencia para la Etapa 2."
      : "Seleção explícita de dataset de referência solicitada para a Etapa 2.";
  }
  if (text === "Repository documentation does not declare a complete input dataset profile.") {
    return lang === "es"
      ? "La documentación del repositorio no declara un perfil completo de dataset de entrada."
      : "A documentação do repositório não declara um perfil completo de dataset de entrada.";
  }
  if (
    (m = text.match(
      /^Execution on the default forensic STR slice \((`[^`]+`)\) produced 0 recognized forensic panel loci\.$/,
    ))
  ) {
    return lang === "es"
      ? `La ejecución sobre el slice forense por defecto (${m[1]}) produjo 0 loci reconocidos del panel forense.`
      : `A execução sobre o recorte forense padrão (${m[1]}) produziu 0 loci reconhecidos do painel forense.`;
  }
  if ((m = text.match(/^Execution on the (\S+) STR reference slice \((`[^`]+`)\)(.*)\.$/))) {
    const tail = localizeRunOutcomeTail(m[3], lang);
    if (tail !== null) {
      return lang === "es"
        ? `La ejecución sobre el slice de referencia ${panelPhrase(m[1], lang)} (${m[2]})${tail}.`
        : `A execução sobre o recorte de referência ${panelPhrase(m[1], lang)} (${m[2]})${tail}.`;
    }
  }
  if (
    (m = text.match(
      /^The documentation states (short|long) reads and names no sequencing platform; the run on the registry's (?:short|long)-read default \((`[^`]+`), ([^)]+)\)(.*)\.$/,
    ))
  ) {
    const tail = localizeRunOutcomeTail(m[4], lang);
    if (tail !== null) {
      const mod = modalityWord(m[1], lang);
      return lang === "es"
        ? `La documentación indica lecturas ${mod} y no nombra la plataforma de secuenciación; la ejecución sobre el dataset por defecto del registro para lecturas ${mod} (${m[2]}, ${platformLabel(m[3], lang)})${tail}.`
        : `A documentação indica leituras ${mod} e não nomeia a plataforma de sequenciamento; a execução sobre o dataset padrão do registro para leituras ${mod} (${m[2]}, ${platformLabel(m[3], lang)})${tail}.`;
    }
  }

  return text;
}

function localizeAdjustmentApplied(text: string, lang: Lang): string {
  if (lang === "en" || !text) return text;

  let m: RegExpMatchArray | null;

  if ((m = text.match(/^Built Conda environment directly from (?:root )?(`[^`]+`) shipped in the commit\.$/))) {
    return lang === "es"
      ? `Se construyó el entorno Conda directamente desde el archivo ${m[1]} incluido en el commit.`
      : `O ambiente Conda foi construído diretamente a partir do arquivo ${m[1]} incluído no commit.`;
  }
  if (
    text ===
    "Executed the documented command as written in a read-only checkout to surface the exact installation or runtime error without modifying repository files."
  ) {
    return lang === "es"
      ? "Se ejecutó el comando documentado tal cual sobre el repositorio en solo lectura para mostrar el error exacto de instalación o ejecución sin modificar archivos."
      : "O comando documentado foi executado tal como escrito sobre o repositório em somente leitura para exibir o erro exato de instalação ou execução sem modificar arquivos.";
  }
  if ((m = text.match(/^Executed root `install\.sh` script shipped in the commit with standard Ubuntu 22\.04 build packages\.$/))) {
    return lang === "es"
      ? "Se ejecutó el script raíz `install.sh` del commit junto con los paquetes estándar de compilación en Ubuntu 22.04."
      : "O script raiz `install.sh` do commit foi executado com os pacotes padrão de compilação do Ubuntu 22.04.";
  }
  if ((m = text.match(/^Installed Python package in a clean virtualenv from root (`[^`]+`)\.$/))) {
    return lang === "es"
      ? `Se instaló el paquete Python en un entorno virtual limpio desde el archivo raíz ${m[1]}.`
      : `O pacote Python foi instalado em um ambiente virtual limpo a partir do arquivo raiz ${m[1]}.`;
  }
  if (text === "Installed standard Ubuntu 22.04 C/C++ build packages and ran `make` against the root `Makefile` shipped in the commit.") {
    return lang === "es"
      ? "Se instalaron los paquetes estándar de compilación C/C++ de Ubuntu 22.04 y se ejecutó `make` sobre el `Makefile` raíz del commit."
      : "Foram instalados os pacotes padrão de compilação C/C++ do Ubuntu 22.04 e executado `make` sobre o `Makefile` raiz do commit.";
  }
  if (text === "Installed standard Ubuntu 22.04 C/C++ build packages and ran CMake against the root `CMakeLists.txt` shipped in the commit.") {
    return lang === "es"
      ? "Se instalaron los paquetes estándar de compilación C/C++ de Ubuntu 22.04 y se ejecutó CMake sobre el `CMakeLists.txt` raíz del commit."
      : "Foram instalados os pacotes padrão de compilação C/C++ do Ubuntu 22.04 e executado CMake sobre o `CMakeLists.txt` raiz do commit.";
  }
  if ((m = text.match(/^Bound positional read-file token (`[^`]+`) to (`[^`]+`)\.$/))) {
    return lang === "es"
      ? `Se vinculó el marcador de archivo de entrada ${m[1]} a la muestra de referencia ${m[2]}.`
      : `O marcador de arquivo de entrada ${m[1]} foi vinculado à amostra de referência ${m[2]}.`;
  }
  if ((m = text.match(/^Bound (`[^`]+`) to (?:reference sample )?(`[^`]+`)\.$/))) {
    return lang === "es"
      ? `Se vinculó ${m[1]} a ${m[2]}.`
      : `Vinculado ${m[1]} a ${m[2]}.`;
  }
  if ((m = text.match(/^Bound (`[^`]+`) to the public GRCh38 reference genome\.$/))) {
    return lang === "es"
      ? `Se vinculó ${m[1]} al genoma público de referencia GRCh38.`
      : `Vinculado ${m[1]} ao genoma público de referência GRCh38.`;
  }
  if ((m = text.match(/^Bound (`[^`]+`) to STRhub's public reference panel (`[^`]+`)\.$/))) {
    return lang === "es"
      ? `Se vinculó ${m[1]} al panel público de referencia de STRhub ${m[2]}.`
      : `Vinculado ${m[1]} ao painel público de referência do STRhub ${m[2]}.`;
  }
  if ((m = text.match(/^Removed trailing (`[^`]+`) synopsis marker for single-sample execution\.$/))) {
    return lang === "es"
      ? `Se quitó el marcador final ${m[1]} para ejecutar sobre una única muestra.`
      : `Removido o marcador final ${m[1]} para execução em amostra única.`;
  }
  if ((m = text.match(/^Resolved (`[^`]+`) paths relative to the cloned repository root\.$/))) {
    return lang === "es"
      ? `Se resolvieron las rutas ${m[1]} de forma relativa a la raíz del repositorio clonado.`
      : `Os caminhos ${m[1]} foram resolvidos em relação à raiz do repositório clonado.`;
  }
  if ((m = text.match(/^Collapsed (?:the multi-sample input list|multi-sample positional arguments \((`[^`]+`)\)) to (?:the single reference sample )?(`[^`]+`)\.$/))) {
    return lang === "es"
      ? `Se redujo la lista de múltiples muestras a la muestra única de referencia ${m[2]}.`
      : `A lista de múltiplas amostras foi reduzida para a amostra única de referência ${m[2]}.`;
  }
  if ((m = text.match(/^Installed standard Ubuntu 22\.04 build packages: (`[^`]+`)\.$/))) {
    return lang === "es"
      ? `Se instalaron paquetes estándar de compilación en Ubuntu 22.04: ${m[1]}.`
      : `Foram instalados pacotes padrão de compilação no Ubuntu 22.04: ${m[1]}.`;
  }
  if (text.startsWith("Configured Git HTTPS URL rewrite (")) {
    const code = text.slice("Configured Git HTTPS URL rewrite ".length);
    return lang === "es"
      ? `Se configuró la reescritura de URLs Git a HTTPS ${code}`
      : `Configurada a reescrita de URLs Git para HTTPS ${code}`;
  }
  if (text === "Initialized Git submodules (`git submodule update --init --recursive`) before building.") {
    return lang === "es"
      ? "Se inicializaron los submódulos Git (`git submodule update --init --recursive`) antes de compilar."
      : "Os submódulos Git (`git submodule update --init --recursive`) foram inicializados antes da compilação.";
  }
  if (text === "Installed the verified commit's Python package into the Conda environment (`python -m pip install --no-deps .`).") {
    return lang === "es"
      ? "Se instaló el paquete Python del commit verificado dentro del entorno Conda (`python -m pip install --no-deps .`)."
      : "O pacote Python do commit verificado foi instalado dentro do ambiente Conda (`python -m pip install --no-deps .`).";
  }
  if ((m = text.match(/^Invoked root script explicitly as (`[^`]+`)\.$/))) {
    return lang === "es"
      ? `Se invocó explícitamente el script raíz como ${m[1]}.`
      : `O script raiz foi invocado explicitamente como ${m[1]}.`;
  }
  if ((m = text.match(/^Pre-created output parent directory \((`[^`]+`)\)\.$/))) {
    return lang === "es"
      ? `Se creó previamente el directorio de salida (${m[1]}).`
      : `O diretório de saída foi criado previamente (${m[1]}).`;
  }
  if (
    (m = text.match(
      /^Installed the exact pinned commit locally \(`python -m pip install \.` from (`[^`]+`) in an isolated Ubuntu 22\.04 virtualenv; 0 source-code files modified, current dependencies resolved dynamically\)\.$/,
    ))
  ) {
    return lang === "es"
      ? `Se instaló localmente el commit exacto fijado (\`python -m pip install .\` desde ${m[1]} en un entorno virtual aislado sobre Ubuntu 22.04; 0 archivos del código fuente modificados y dependencias actuales resueltas al vuelo).`
      : `O commit exato fixado foi instalado localmente (\`python -m pip install .\` a partir de ${m[1]} em um ambiente virtual isolado no Ubuntu 22.04; 0 arquivos de código-fonte modificados e dependências atuais resolvidas dinamicamente).`;
  }
  if (
    (m = text.match(
      /^Applied explicit user-selected sequencing platform override \((`[^`]+`) -> ([^,]+), dataset (`[^`]+`)\)(?: for Level 2 evaluation)?\.$/,
    ))
  ) {
    const platLoc =
      m[2] === "Illumina short reads"
        ? lang === "es"
          ? "lecturas cortas Illumina"
          : "leituras curtas Illumina"
        : lang === "es"
          ? "lecturas largas Oxford Nanopore"
          : "leituras longas Oxford Nanopore";
    return lang === "es"
      ? `Se aplicó la selección explícita de plataforma indicada por el usuario (${m[1]} -> ${platLoc}, dataset ${m[3]}) para evaluar el Nivel 2.`
      : `Aplicada a seleção explícita de plataforma informada pelo usuário (${m[1]} -> ${platLoc}, dataset ${m[3]}) para avaliar o Nível 2.`;
  }
  if (
    (m = text.match(
      /^Applied explicit user-selected read-modality override \((`[^`]+`) -> (short|long) reads(?: \(([^)]+) reference data\))?, dataset (`[^`]+`)\)( for (?:Level|Stage) 2 evaluation)?\.$/,
    ))
  ) {
    const mod = modalityWord(m[2], lang);
    const data = m[3] ? (lang === "es" ? ` (datos de referencia ${m[3]})` : ` (dados de referência ${m[3]})`) : "";
    return lang === "es"
      ? `Se aplicó la selección explícita de modalidad de lectura indicada por el usuario (${m[1]} -> lecturas ${mod}${data}, dataset ${m[4]})${m[5] ? " para evaluar el Nivel 2" : ""}.`
      : `Aplicada a seleção explícita de modalidade de leitura informada pelo usuário (${m[1]} -> leituras ${mod}${data}, dataset ${m[4]})${m[5] ? " para avaliar o Nível 2" : ""}.`;
  }
  if (
    (m = text.match(
      /^Applied explicit user-selected dataset override \((`[^`]+`) -> (.+), dataset (`[^`]+`)\)( for (?:Level|Stage) 2 evaluation)?\.$/,
    ))
  ) {
    const rawDesc = m[2];
    const modMatch = rawDesc.match(/^(short|long) reads(?: \(([^)]+) reference data\))?$/);
    if (modMatch) {
      const mod = modalityWord(modMatch[1], lang);
      const data = modMatch[2]
        ? lang === "es"
          ? ` (datos de referencia ${modMatch[2]})`
          : ` (dados de referência ${modMatch[2]})`
        : "";
      return lang === "es"
        ? `Se aplicó la selección explícita de dataset indicada por el usuario (${m[1]} -> lecturas ${mod}${data}, dataset ${m[3]})${m[4] ? " para evaluar la Etapa 2" : ""}.`
        : `Aplicada a seleção explícita de dataset informada pelo usuário (${m[1]} -> leituras ${mod}${data}, dataset ${m[3]})${m[4] ? " para avaliar a Etapa 2" : ""}.`;
    }
    return lang === "es"
      ? `Se aplicó el dataset de referencia de STRhub seleccionado por el usuario (${m[1]} -> ${rawDesc}, dataset ${m[3]})${m[4] ? " para evaluar la Etapa 2" : ""}.`
      : `Aplicado o dataset de referência do STRhub selecionado pelo usuário (${m[1]} -> ${rawDesc}, dataset ${m[3]})${m[4] ? " para avaliar a Etapa 2" : ""}.`;
  }
  if (
    (m = text.match(
      /^Retried execution in the same built container \(without rebuilding Docker\) against the matching medical STR reference slice \((`[^`]+`)\)(.*)\.$/,
    ))
  ) {
    const result = localizeRetryResult(m[2], lang);
    if (result !== null) {
      return lang === "es"
        ? `Se reintentó la ejecución en el mismo contenedor ya compilado (sin reconstruir Docker) contra el slice médico de referencia correspondiente (${m[1]})${result}.`
        : `A execução foi repetida no mesmo contêiner já construído (sem reconstruir o Docker) contra o recorte médico de referência correspondente (${m[1]})${result}.`;
    }
  }
  if (
    (m = text.match(
      /^Retried execution in the same built container \(without rebuilding Docker\) against the registered (\S+) STR reference slice of the same reads \((`[^`]+`)\)(?:; tried first because the repository's catalog (`[^`]+`) covers (\d+) (locus|loci) of it)?(.*)\.$/,
    ))
  ) {
    const result = localizeRetryResult(m[6], lang);
    if (result !== null) {
      const choice = m[3]
        ? lang === "es"
          ? `; se probó primero porque el catálogo del repositorio ${m[3]} cubre ${m[4]} ${m[5]} de ese slice`
          : `; testado primeiro porque o catálogo do repositório ${m[3]} cobre ${m[4]} ${m[5]} desse recorte`
        : "";
      return lang === "es"
        ? `Se reintentó la ejecución en el mismo contenedor ya compilado (sin reconstruir Docker) contra el slice de referencia ${panelPhrase(m[1], lang)} registrado de las mismas lecturas (${m[2]})${choice}${result}.`
        : `A execução foi repetida no mesmo contêiner já construído (sem reconstruir o Docker) contra o recorte de referência ${panelPhrase(m[1], lang)} registrado das mesmas leituras (${m[2]})${choice}${result}.`;
    }
  }
  if (
    (m = text.match(
      /^Retried execution in the same built container \(without rebuilding Docker\) against the registered (short|long)-read dataset of another platform \((`[^`]+`), ([^)]+)\), same STR panel(.*)\.$/,
    ))
  ) {
    const result = localizeRetryResult(m[4], lang);
    if (result !== null) {
      const mod = modalityWord(m[1], lang);
      return lang === "es"
        ? `Se reintentó la ejecución en el mismo contenedor ya compilado (sin reconstruir Docker) contra el dataset registrado de lecturas ${mod} de otra plataforma (${m[2]}, ${platformLabel(m[3], lang)}), con el mismo panel STR${result}.`
        : `A execução foi repetida no mesmo contêiner já construído (sem reconstruir o Docker) contra o dataset registrado de leituras ${mod} de outra plataforma (${m[2]}, ${platformLabel(m[3], lang)}), com o mesmo painel STR${result}.`;
    }
  }

  return text;
}

function localizeAuthorFix(text: string, lang: Lang): string {
  if (lang === "en" || !text) return text;

  let m: RegExpMatchArray | null;

  if ((m = text.match(/^Add a copyable installation block to README\.md:\n(`[^`]+`)\.$/))) {
    return lang === "es"
      ? `Agregar un bloque de instalación copiable en \`README.md\`:\n${m[1]}.`
      : `Adicionar um bloco de instalação copiável no \`README.md\`:\n${m[1]}.`;
  }
  if (text === "Add a copyable installation block directly to README.md.") {
    return lang === "es"
      ? "Agregar un bloque de instalación copiable directamente en `README.md`."
      : "Adicionar um bloco de instalação copiável diretamente no `README.md`.";
  }
  if ((m = text.match(/^Document an explicit input flag \(e\.g\. `--bam` \/ `-i`\) if supported, or ship a small example file at (`[^`]+`) in the repository so the documented command runs verbatim\.$/))) {
    return lang === "es"
      ? `Documentar un parámetro explícito de entrada (por ejemplo \`--bam\` o \`-i\`) si está soportado, o incluir un pequeño archivo de ejemplo en ${m[1]} dentro del repositorio para que el comando corra tal cual.`
      : `Documentar um parâmetro explícito de entrada (por exemplo \`--bam\` ou \`-i\`) se suportado, ou incluir um pequeno arquivo de exemplo em ${m[1]} no repositório para que o comando execute literalmente.`;
  }
  if ((m = text.match(/^Ship a small example file at (`[^`]+`) in the repository so (`[^`]+`) runs verbatim, or document a standard input flag \(e\.g\. `--bam` \/ `-i`\) if supported\.$/))) {
    return lang === "es"
      ? `Incluir un pequeño archivo de ejemplo en ${m[1]} dentro del repositorio para que ${m[2]} corra sin cambios, o documentar un parámetro estándar de entrada (por ejemplo \`--bam\` o \`-i\`).`
      : `Incluir um pequeno arquivo de exemplo em ${m[1]} no repositório para que ${m[2]} execute sem alterações, ou documentar um parâmetro padrão de entrada (por exemplo \`--bam\` ou \`-i\`).`;
  }
  if (text === "Include a single-sample invocation example in README.md alongside multi-sample syntax.") {
    return lang === "es"
      ? "Incluir un ejemplo de invocación para una única muestra en `README.md` junto a la sintaxis multimuestra."
      : "Incluir um exemplo de invocação para amostra única no `README.md` junto à sintaxe multiamostra.";
  }
  if (text === "Provide a concrete copy-pasteable single-sample command without ellipsis markers in README.md.") {
    return lang === "es"
      ? "Incluir en `README.md` un comando concreto para una muestra sin puntos suspensivos."
      : "Incluir no `README.md` um comando concreto para uma amostra sem reticências.";
  }
  if ((m = text.match(/^Write paths relative to the repository root after (`[^`]+`) in README\.md\.$/))) {
    return lang === "es"
      ? `Escribir las rutas relativas a la raíz del repositorio tras ${m[1]} en \`README.md\`.`
      : `Escrever os caminhos relativos à raiz do repositório após ${m[1]} no \`README.md\`.`;
  }
  if ((m = text.match(/^Add (`[^`]+`) (?:before the command )?to README\.md\.$/))) {
    return lang === "es"
      ? `Agregar ${m[1]} en \`README.md\`.`
      : `Adicionar ${m[1]} no \`README.md\`.`;
  }
  if (text === "Document `git clone --recursive <repo-url>` in README.md.") {
    return lang === "es"
      ? "Documentar `git clone --recursive <url-del-repositorio>` en `README.md`."
      : "Documentar `git clone --recursive <url-do-repositorio>` no `README.md`.";
  }
  if (
    text ===
    "Accept direct CLI file flags (e.g. `--bam sample.bam --out results/`) or ship working relative example paths in the repository configuration."
  ) {
    return lang === "es"
      ? "Admitir parámetros directos por línea de comandos (por ejemplo `--bam sample.bam --out results/`) o incluir rutas relativas funcionales de exemplo en la configuración del repositorio.".replace("exemplo", "ejemplo")
      : "Aceitar parâmetros diretos por linha de comando (por exemplo `--bam sample.bam --out results/`) ou incluir caminhos relativos funcionais de exemplo na configuração do repositório.";
  }
  if (
    (m = text.match(
      /^Document local installation from a cloned checkout \(`python3 -m venv \.venv && source \.venv\/bin\/activate && pip install \.`\) and pin critical dependency versions in (`[^`]+`) or `requirements\.txt`\.$/,
    ))
  ) {
    return lang === "es"
      ? `Documentar la instalación local sobre una copia clonada (\`python3 -m venv .venv && source .venv/bin/activate && pip install .\`) y fijar versiones críticas de dependencias en ${m[1]} o \`requirements.txt\`.`
      : `Documentar a instalação local em um clone do repositório (\`python3 -m venv .venv && source .venv/bin/activate && pip install .\`) e fixar versões críticas de dependências em ${m[1]} ou \`requirements.txt\`.`;
  }
  if (
    (m = text.match(
      /^Declare the expected sequencing platform \(for example ([^)]+)\) alongside the example command in `README\.md`\.$/,
    ))
  ) {
    return lang === "es"
      ? `Declarar la plataforma de secuenciación esperada (por ejemplo ${m[1]}) junto al comando de ejemplo en \`README.md\`.`
      : `Declarar a plataforma de sequenciamento esperada (por exemplo ${m[1]}) junto ao comando de exemplo no \`README.md\`.`;
  }
  if (
    text ===
    "Declare the target STR panel or expected locus catalog (for example forensic CODIS vs disease-associated expansion loci) in `README.md`."
  ) {
    return lang === "es"
      ? "Declarar el panel STR objetivo o el catálogo esperado de loci (por ejemplo marcadores forenses CODIS frente a loci médicos de expansión) en `README.md`."
      : "Declarar o painel STR alvo ou o catálogo esperado de loci (por exemplo marcadores forenses CODIS versus loci médicos de expansão) no `README.md`.";
  }
  if (
    (m = text.match(
      /^Name the sequencing platform the tool expects \(for example (.+) for (short|long) reads\) alongside the example command in `README\.md`\.$/,
    ))
  ) {
    const mod = modalityWord(m[2], lang);
    const example = /^the (?:short|long)-read platform$/.test(m[1])
      ? lang === "es"
        ? `la plataforma de lecturas ${mod}`
        : `a plataforma de leituras ${mod}`
      : m[1].split(" or ").join(lang === "es" ? " o " : " ou ");
    return lang === "es"
      ? `Nombrar la plataforma de secuenciación que espera la herramienta (por ejemplo ${example} para lecturas ${mod}) junto al comando de ejemplo en \`README.md\`.`
      : `Indicar a plataforma de sequenciamento que a ferramenta espera (por exemplo ${example} para leituras ${mod}) junto ao comando de exemplo no \`README.md\`.`;
  }

  return text;
}

const localizeWhatFailedNamed = withReadmeName(localizeWhatFailed);
const localizeAdjustmentAppliedNamed = withReadmeName(localizeAdjustmentApplied);
const localizeAuthorFixNamed = withReadmeName(localizeAuthorFix);

export function localizeAssistedAdjustment(
  adj: VerifiedAssistedAdjustment,
  lang: Lang,
): VerifiedAssistedAdjustment {
  if (lang === "en") return adj;
  return {
    ...adj,
    what_failed_strict: localizeWhatFailedNamed(adj.what_failed_strict, lang),
    adjustment_applied: localizeAdjustmentAppliedNamed(adj.adjustment_applied, lang),
    author_fix: localizeAuthorFixNamed(adj.author_fix, lang),
  };
}

export function localizeManualBaseEnv(base: string | null | undefined, lang: Lang): string | undefined {
  if (!base) return undefined;
  if (lang === "en") return base;
  if (lang === "es") {
    return base
      .replace(/\bConda ([^\s]+) Python ([0-9.]+) environment\b/i, "Entorno Conda $1 con Python $2")
      .replace(/\bwith compiled SWIG C extension\b/i, "con extensión C SWIG compilada")
      .replace(/\benvironment\b/gi, "entorno");
  }
  return base
    .replace(/\bConda ([^\s]+) Python ([0-9.]+) environment\b/i, "Ambiente Conda $1 com Python $2")
    .replace(/\bwith compiled SWIG C extension\b/i, "com extensão C SWIG compilada")
    .replace(/\benvironment\b/gi, "ambiente");
}

export function isNarrativeStepsList(steps: string[] | undefined): boolean {
  if (!steps || steps.length === 0) return false;
  return steps.every((s) => {
    const t = s.trim();
    return /^[A-ZÁÉÍÓÚÑ]/.test(t) && /\.\s*$/.test(t);
  });
}

export function localizeManualStepLine(line: string, lang: Lang): string {
  if (lang === "en" || !line) return line;
  let m: RegExpMatchArray | null;

  if ((m = line.match(/^Cloned (`[^`]+`) at commit (`[^`]+`) without modifying any file in the checkout\.$/))) {
    return lang === "es"
      ? `Se clonó ${m[1]} en el commit ${m[2]} sin modificar ningún archivo del repositorio.`
      : `Clonado ${m[1]} no commit ${m[2]} sem modificar nenhum arquivo do repositório.`;
  }
  if ((m = line.match(/^Created an isolated (`[^`]+`) conda environment with (.+)\.$/))) {
    const rest = lang === "es" ? m[2].replace(/\s+and\s+(`[^`]+`)$/, " y $1") : m[2].replace(/\s+and\s+(`[^`]+`)$/, " e $1");
    return lang === "es"
      ? `Se creó un entorno Conda aislado (${m[1]}) con ${rest}.`
      : `Criado um ambiente Conda isolado (${m[1]}) com ${rest}.`;
  }
  if ((m = line.match(/^Built the SWIG C extension \((.+)\) to produce (`[^`]+`) while keeping the upstream checkout untouched\.$/))) {
    const inner = lang === "es"
      ? m[1].replace(" inside ", " dentro de ").replace(" in a separate build copy ", " en una copia de compilación separada ")
      : m[1].replace(" inside ", " dentro de ").replace(" in a separate build copy ", " em uma cópia de compilação separada ");
    return lang === "es"
      ? `Se compiló la extensión C SWIG (${inner}) generando ${m[2]} sin alterar el código original.`
      : `Compilada a extensão C SWIG (${inner}) gerando ${m[2]} sem alterar o código original.`;
  }
  if ((m = line.match(/^Prepared (`[^`]+`) with the (\d+) CODIS loci in RepeatHMM's 8-column (`[^`]+`) format \((.+)\), staged (`[^`]+`) \(\+ (`[^`]+`)\) and (`[^`]+`) \(\+ (`[^`]+`)\), and ran (`[^`]+`)\.$/))) {
    const note = lang === "es"
      ? m[4]
          .replace("predefined CODIS entries from", "entradas CODIS predefinidas de")
          .replace(" plus ", " más ")
          .replace(/\s+and\s+/g, " y ")
      : m[4]
          .replace("predefined CODIS entries from", "entradas CODIS predefinidas de")
          .replace(" plus ", " mais ")
          .replace(/\s+and\s+/g, " e ");
    return lang === "es"
      ? `Se preparó ${m[1]} con los ${m[2]} loci CODIS en el formato ${m[3]} de 8 columnas de RepeatHMM (${note}), se dispusieron ${m[5]} (${m[6]}) y ${m[7]} (${m[8]}), y se ejecutó ${m[9]}.`
      : `Preparado ${m[1]} com os ${m[2]} loci CODIS no formato ${m[3]} de 8 colunas do RepeatHMM (${note}), preparados ${m[5]} (${m[6]}) e ${m[7]} (${m[8]}), e executado ${m[9]}.`;
  }

  return line;
}
