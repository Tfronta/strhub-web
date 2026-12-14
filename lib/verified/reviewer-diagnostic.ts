import type { VerifiedAssistedRun } from "@/types/verified";

export interface ReviewerFinding {
  id: string;
  where: string;
  tryNext: string;
}

export interface ReviewerDiagnosticResult {
  installPassed: boolean;
  primaryBinaryMissing?: boolean;
  findings: ReviewerFinding[];
}

type Lang = "en" | "es" | "pt";

function normLang(lang?: string): Lang {
  if (lang === "es" || lang === "pt") return lang;
  return "en";
}

function uniqueStrings(items: string[], max = 4): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = raw.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= max) break;
  }
  return out;
}

function stripContainerPrefix(p: string): string {
  return p
    .replace(/^['"`]+|['"`,;:!]+$/g, "")
    .replace(/^\/(?:opt\/tool|app)\//, "");
}

function extractManifestFile(installCmds?: string[]): string | null {
  if (!installCmds) return null;
  for (const cmd of installCmds) {
    const m = cmd.match(/(?:--file[= ]|-f\s+|-r\s+)([^\s'"]+)/);
    if (m?.[1]) return stripContainerPrefix(m[1]);
  }
  if (installCmds.some((c) => /\bbash\s+install\.sh\b/.test(c))) {
    return "install.sh";
  }
  return null;
}

function extractConfigFiles(runCmd: string, buildLog: string, runLog: string): string[] {
  const found: string[] = [];
  // 1. Config files explicitly mentioned in logs under /opt/tool/... or relative paths
  const logRe = /(?:\/opt\/tool\/|\/app\/|\b)((?:config|pipelines|conf|etc)\/[A-Za-z0-9_./-]+\.(?:groovy|config|cfg|ini|txt|ya?ml|json|toml))\b/g;
  for (const src of [buildLog, runLog, runCmd]) {
    let m: RegExpExecArray | null;
    logRe.lastIndex = 0;
    while ((m = logRe.exec(src)) !== null) {
      if (m[1]) found.push(stripContainerPrefix(m[1]));
    }
  }
  // 2. Any *Config*.txt / *.groovy / *.cfg token on the run command
  const tokRe = /(?:^|\s)([A-Za-z0-9_./-]*(?:config|Config|conf)[A-Za-z0-9_./-]*\.(?:txt|groovy|cfg|ini|ya?ml|json|toml))(?=\s|$)/g;
  let tm: RegExpExecArray | null;
  while ((tm = tokRe.exec(runCmd)) !== null) {
    if (tm[1]) found.push(stripContainerPrefix(tm[1]));
  }
  return uniqueStrings(found, 3);
}

// A file the program could not open, whatever printed it: the verb, the file,
// and that it was being opened or was not there. Keep in step with the
// `cannot_open` rules of harness/diagnose_log.py. A shared library or a
// display is not a file the command names, and does not match.
const CANNOT_OPEN_RE =
  /(?:cannot|can'?t|could\s*n[o']t|failed to|unable to)\s+open\s+(?:(?:input|output)\s+)?(?:file\s+)?['"`]?([^\s'"`:]+)['"`]?(?:\s+for\s+(?:reading|writing)\b|\s*:\s*No such file)/i;

export function findUnopenedFile(log: string): string | null {
  for (const line of (log || "").split("\n")) {
    const m = line.match(CANNOT_OPEN_RE);
    if (m?.[1]) return stripContainerPrefix(m[1]);
  }
  return null;
}

// Download and unpacking failures, classified by phase rather than by the tool
// that printed them. Keep in step with the `build_download_failed` rules of
// harness/diagnose_log.py, which reads the log line by line the same way.
const DOWNLOAD_FAILURE_RULES: RegExp[] = [
  // BuildKit's own line for a RUN step that downloads with wget/curl and fails.
  /process "\/bin\/sh -c [^"]*?\b(?:wget|curl)\b[^"]*?(https?:\/\/[^\s"]+)[^"]*" did not complete successfully/i,
  // CMake ExternalProject extraction.
  /(?:Problem extracting tar(?::\s*(\S+))?|error:\s*extract of\s*['"]([^'"]+)['"]\s*failed)/i,
  /(?:file DOWNLOAD HASH mismatch|Download failed\.\s+Status:\s+\d+[^\n]*|error:\s*downloading\s*['"](https?:\/\/[^'"]+)['"]|gzip:\s*stdin:\s*not in gzip format|bzip2:\s*[^\n]*is not a bzip2 file|tar:\s*This does not look like a tar archive)/i,
  // curl exiting with an error: `curl: (22) The requested URL returned error: 404`.
  /curl:\s*\(\d+\)[^\n]*/i,
  // wget: `ERROR 404: Not Found.`, `wget: unable to resolve host address ...`.
  /(?:\bERROR\s+[45]\d\d:\s[^\n]*|wget:\s*(?:unable to resolve host address|cannot\b|server returned error)[^\n]*)/i,
  // pip's clone of a version-control requirement.
  /git clone\b[^\n]*?((?:https?|ssh|git):\/\/\S+)[^\n]*did not run successfully/i,
  // Any decompressor rejecting the file it was given (gzip, bzip2, xz, zstd, unzip, tar).
  /(?:\b(?:gzip|gunzip|bzip2|bunzip2|xz|unxz|lzma|zstd|unzip|tar)\b[^\n]*?(?:not in \S+ format|is not a \S+ file|file format not recognized|does not look like a \S+ archive|unknown header|invalid compressed data|unexpected end of (?:file|input))|End-of-central-directory signature not found|cannot find zipfile directory)/i,
];

// Where a download was fetched from, when the failing line does not say.
const DOWNLOADING_URL =
  /(?:\bDownloading\b[^\n]*?\bfrom\s+(https?:\/\/\S+)|Using\s+src=['"](https?:\/\/[^'"]+)['"]|\bURL\s+['"]?(https?:\/\/[^'"\s]+)|^--\d{4}-\d\d-\d\d \d\d:\d\d:\d\d--\s+((?:https?|ftp):\/\/\S+)|\b(?:curl|wget|git clone)\b[^\n]*?((?:https?|ftp):\/\/\S+))/i;

const HELP_LINE = /^(?:usage:|options?:|arguments?:|-{1,2}[a-z])/i;

function cleanCapture(value: string): string {
  return value
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/[:;,.]+$/, "")
    .replace(/^["'`]+|["'`]+$/g, "");
}

export interface DownloadFailure {
  /** The URL or archive the failing step fetched or unpacked, when the log names it. */
  target: string | null;
  /** The failure is pip's clone of a version-control requirement. */
  vcsClone: boolean;
}

/** The first download or unpacking failure in a build log, if any. */
export function findDownloadFailure(logText: string): DownloadFailure | null {
  let lastDownloadUrl: string | null = null;
  for (const raw of (logText || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || HELP_LINE.test(line)) continue;
    const mDl = line.match(DOWNLOADING_URL);
    if (mDl) {
      const url = mDl.slice(1).find((g) => g);
      if (url) lastDownloadUrl = cleanCapture(url);
    }
    for (const rule of DOWNLOAD_FAILURE_RULES) {
      const m = line.match(rule);
      if (!m) continue;
      const captured = m.slice(1).find((g) => g && !/^\d+$/.test(g));
      const urlHere = line.match(/(?:https?|ssh|git|ftp):\/\/[^\s'"]+/i);
      const target =
        (captured ? cleanCapture(captured) : "") ||
        (urlHere ? cleanCapture(urlHere[0]) : "") ||
        lastDownloadUrl ||
        null;
      return { target, vcsClone: /\bgit clone\b/i.test(line) };
    }
  }
  return null;
}

function extractScriptLauncher(runCmd: string): string | null {
  const m = runCmd.trim().match(/^(?:(?:bash|sh|python3?|perl)\s+)?(\.?\/?[A-Za-z0-9_./-]+\.(?:sh|py|pl))\b/);
  return m?.[1] ?? null;
}

/**
 * Pure, tool-agnostic diagnostic extractor for reviewers when Step 2 stops.
 * Emits probable cause + actionable manual hint ONLY when concrete observable
 * signals exist in the build/runtime terminal logs or command structure.
 */
export function buildReviewerDiagnostic(
  assisted: VerifiedAssistedRun,
  buildLogText: string,
  runLogText: string,
  language?: string,
): ReviewerDiagnosticResult | null {
  if (!assisted.attempted || assisted.passed) return null;

  const lang = normLang(language);
  const installPassed = Boolean(assisted.gates?.installs);
  const vc = assisted.verified_commands;
  const runCmd = vc?.run ?? "";
  const findings: ReviewerFinding[] = [];

  if (!installPassed) {
    const manifestFile = extractManifestFile(vc?.install) ?? "environment.yml";

    // Signal 1A: Conda / Mamba solver conflict
    const isCondaConflict =
      /UnsatisfiableError|LibMambaUnsatisfiableError|Could not solve for environment specs|conflicts with any installable versions/i.test(
        buildLogText,
      );
    if (isCondaConflict) {
      const pkgMatches: string[] = [];
      const treeRe = /[├└]─\s+([A-Za-z0-9_.-]+)\s+(?:==|>=|<=|=|\[|\d)/g;
      let m: RegExpExecArray | null;
      while ((m = treeRe.exec(buildLogText)) !== null) {
        if (m[1] && m[1] !== "python") pkgMatches.push(m[1]);
      }
      const pkgs = uniqueStrings(pkgMatches, 3);
      const pkgNoteEn = pkgs.length > 0 ? ` (involving \`${pkgs.join("`, `")}\`)` : "";
      const pkgNoteEs = pkgs.length > 0 ? ` (involucrando \`${pkgs.join("`, `")}\`)` : "";
      const pkgNotePt = pkgs.length > 0 ? ` (envolvendo \`${pkgs.join("`, `")}\`)` : "";

      findings.push({
        id: "conda_pin_conflict",
        where:
          lang === "es"
            ? `Probablemente el bloqueo está en versiones antiguas fijadas de forma estricta dentro de \`${manifestFile}\`${pkgNoteEs}, que chocan en los canales actuales de Conda.`
            : lang === "pt"
              ? `Provavelmente o bloqueio está em versões antigas fixadas de forma estrita dentro de \`${manifestFile}\`${pkgNotePt}, que conflitam nos canais atuais do Conda.`
              : `The blocker is likely strict legacy version pins inside \`${manifestFile}\`${pkgNoteEn} that conflict on current Conda channels.`,
        tryNext:
          lang === "es"
            ? `Podés probar editar \`${manifestFile}\` quitando los números de versión exactos (\`==\` o \`=\`) en dependencias secundarias para que Conda elija compilaciones compatibles actuales.`
            : lang === "pt"
              ? `Você pode tentar editar \`${manifestFile}\` removendo os números de versão exatos (\`==\` ou \`=\`) nas dependências secundárias para que o Conda resolva versões compatíveis atuais.`
              : `Try editing \`${manifestFile}\` to relax exact version pins (\`==\` or \`=\`) on secondary packages so Conda can resolve compatible current builds.`,
      });
    }

    // Signal 1A-0: Build time limit exceeded
    const mBuildTimeout = buildLogText.match(
      /STRhub:\s+the build was stopped at the time limit of (\d+) minutes/i,
    );
    if (mBuildTimeout) {
      const mins = mBuildTimeout[1] || "20";
      findings.push({
        id: "build_timeout",
        where:
          lang === "es"
            ? `La construcción del entorno superó el límite de tiempo de ${mins} minutos del runner automático antes de completarse.`
            : lang === "pt"
              ? `A construção do ambiente excedeu o limite de tempo de ${mins} minutos do runner automático antes de terminar.`
              : `Environment build exceeded the ${mins}-minute automated runner time limit before completing.`,
        tryNext:
          lang === "es"
            ? "Si la instalación usa un manifiesto Conda muy extenso o con cientos de versiones fijadas, recortá paquetes innecesarios o definí un conjunto liviano de dependencias directas (o `mamba`) para que entornos limpios resuelvan dentro de los límites estándar de CI."
            : lang === "pt"
              ? "Se a instalação usa um manifesto Conda muito extenso ou com centenas de versões fixadas, remova pacotes desnecessários ou defina um conjunto enxuto de dependências diretas (ou `mamba`) para que ambientes limpos resolvam dentro dos limites padrão de CI."
              : "If setup uses a large or strictly pinned Conda manifest, trim unused packages or specify a lightweight set of direct dependencies (or `mamba`) so clean environments resolve within standard CI limits.",
      });
    }

    // Signal 1B: Python / pip version incompatibility
    const mPipNoMatch = buildLogText.match(/No matching distribution found for\s+([^\s\n]+)/i);
    if (!isCondaConflict && (/Requires-Python/i.test(buildLogText) || mPipNoMatch)) {
      const pkg = mPipNoMatch?.[1] ? stripContainerPrefix(mPipNoMatch[1]) : null;
      findings.push({
        id: "pip_version_conflict",
        where:
          lang === "es"
            ? `Probablemente el bloqueo está en una incompatibilidad entre la versión activa de Python y los paquetes solicitados${pkg ? ` (\`${pkg}\`)` : ""}.`
            : lang === "pt"
              ? `Provavelmente o bloqueio está em uma incompatibilidade entre a versão ativa do Python e os pacotes solicitados${pkg ? ` (\`${pkg}\`)` : ""}.`
              : `The blocker is likely a compatibility mismatch between the active Python version and requested packages${pkg ? ` (\`${pkg}\`)` : ""}.`,
        tryNext:
          lang === "es"
            ? "Declará explícitamente la versión de Python requerida en `README.md` (por ejemplo creando un entorno Conda o virtual con una versión compatible de Python) antes de instalar las dependencias."
            : lang === "pt"
              ? "Declare explicitamente a versão do Python exigida no `README.md` (por exemplo criando um ambiente Conda ou virtual com uma versão compatível do Python) antes de instalar as dependências."
              : "Declare the required Python version explicitly in `README.md` (for example by creating a Conda or virtual environment with a compatible Python version) before installing dependencies.",
      });
    }

    // Signal 1C: Missing C/C++ header or linker library
    const mHeader = buildLogText.match(/fatal error:\s*([^\s:]+\.h(?:pp)?):\s*No such file/i);
    const mLinker = buildLogText.match(/cannot find (-l[A-Za-z0-9_+-]+)/i);
    const missingNative = mHeader?.[1] ?? mLinker?.[1] ?? null;
    if (missingNative) {
      findings.push({
        id: "native_missing_dep",
        where:
          lang === "es"
            ? `La compilación nativa se detuvo al no encontrar \`${missingNative}\`.`
            : lang === "pt"
              ? `A compilação nativa parou por não encontrar \`${missingNative}\`.`
              : `Native compilation stopped because \`${missingNative}\` was not found.`,
        tryNext:
          lang === "es"
            ? `Podés probar instalar el paquete de desarrollo (\`-dev\`) correspondiente a \`${missingNative}\` en tu sistema antes de compilar.`
            : lang === "pt"
              ? `Você pode tentar instalar o pacote de desenvolvimento (\`-dev\`) correspondente a \`${missingNative}\` no sistema antes de compilar.`
              : `Try installing the system \`-dev\` library providing \`${missingNative}\` before running the compiler.`,
      });
    }

    // Signal 1D: a download or unpacking failure during the build, whichever
    // tool printed it (CMake, curl, wget, pip's clone of a VCS requirement, a
    // decompressor). Mirror of `build_download_failed` in harness/diagnose_log.py.
    const download = findDownloadFailure(buildLogText);
    if (download) {
      const rawTarget = download.target;
      const target = rawTarget
        ? /^(?:https?|ssh|git|ftp):\/\//i.test(rawTarget)
          ? rawTarget
          : rawTarget.split("/").pop() || rawTarget
        : null;
      const targetNote = target ? ` (\`${target}\`)` : "";
      findings.push(
        download.vcsClone
          ? {
              id: "broken_build_archive_url",
              where:
                lang === "es"
                  ? `La instalación no pudo clonar un requisito de control de versiones${targetNote}; el repositorio puede haberse movido, borrado o vuelto privado.`
                  : lang === "pt"
                    ? `A instalação não conseguiu clonar um requisito de controle de versão${targetNote}; o repositório pode ter sido movido, apagado ou tornado privado.`
                    : `The installation could not clone a version-control requirement${targetNote}; the repository may have moved, been deleted or made private.`,
              tryNext:
                lang === "es"
                  ? "Podés verificar que el repositorio que nombra el requisito siga siendo público en esa dirección, o fijar una versión publicada del paquete en el índice de paquetes."
                  : lang === "pt"
                    ? "Você pode verificar se o repositório indicado pelo requisito continua público nesse endereço, ou fixar uma versão publicada do pacote no índice de pacotes."
                    : "Check that the repository the requirement names is still public at that address, or pin a released version of the package from the package index.",
            }
          : {
              id: "broken_build_archive_url",
              where:
                lang === "es"
                  ? `La compilación falló al descargar o extraer un archivo externo${targetNote}; suele ocurrir cuando una URL de terceros quedó caída o devolvió una respuesta inválida.`
                  : lang === "pt"
                    ? `A compilação falhou ao baixar ou extrair um arquivo externo${targetNote}; isso costuma ocorrer quando uma URL de terceiros saiu do ar ou retornou uma resposta inválida.`
                    : `Compilation failed while downloading or extracting an external dependency${targetNote}, typically caused by a retired or unreachable upstream URL.`,
              tryNext:
                lang === "es"
                  ? "Podés actualizar la URL de descarga externa en los archivos de compilación (por ejemplo `CMakeLists.txt`, `ExternalProject` o el `Dockerfile`) hacia un release activo o proveer la librería preinstalada del sistema."
                  : lang === "pt"
                    ? "Você pode atualizar a URL de download externo nos arquivos de compilação (por exemplo `CMakeLists.txt`, `ExternalProject` ou o `Dockerfile`) para um release ativo ou usar a biblioteca pré-instalada do sistema."
                    : "Update the third-party download URL in the build scripts (such as `CMakeLists.txt`, `ExternalProject` or the `Dockerfile`) to an active mirror, or link against a pre-installed system library.",
            },
      );
    }

    // Signal 1E: Autotools auxiliary scripts absent before ./configure
    if (
      findings.length < 2 &&
      /(?:cannot find required auxiliary files:\s*[^\n]+|cannot run \/bin\/sh [^\n]*config\.(?:sub|guess))/i.test(
        buildLogText,
      )
    ) {
      findings.push({
        id: "autotools_aux_missing",
        where:
          lang === "es"
            ? "La configuración autotools se detuvo porque faltan archivos auxiliares (`config.sub` / `config.guess`) en una dependencia o subproyecto."
            : lang === "pt"
              ? "A configuração autotools parou por falta de arquivos auxiliares (`config.sub` / `config.guess`) em uma dependência ou subprojeto."
              : "Autotools configuration stopped because auxiliary scripts (`config.sub` / `config.guess`) are absent from the checkout or a vendored dependency.",
        tryNext:
          lang === "es"
            ? "Podés ejecutar `autoreconf -i` (o `automake --add-missing`) antes de `./configure` en los pasos de compilación."
            : lang === "pt"
              ? "Você pode executar `autoreconf -i` (ou `automake --add-missing`) antes de `./configure` nas etapas de compilação."
              : "Run `autoreconf -i` (or `automake --add-missing`) prior to `./configure` in the build steps.",
      });
    }

    return { installPassed, findings: findings.slice(0, 2) };
  }

  // --- installPassed === true, stopped during execution (`runs: false` or `io: false`) ---
  const configFiles = extractConfigFiles(runCmd, buildLogText, runLogText);
  const configList = configFiles.map((f) => `\`${f}\``).join(", ");
  const launcher = extractScriptLauncher(runCmd);

  // Signal 2A: Unedited `path/to/...` placeholder surfaced in runtime log
  const mPlaceholder = runLogText.match(/(path\/to\/[A-Za-z0-9_./-]+)/i);
  if (mPlaceholder?.[1]) {
    const ph = stripContainerPrefix(mPlaceholder[1]);
    const cfgWhereEn = configList ? ` inside ${configList}` : " in an internal configuration file";
    const cfgWhereEs = configList ? ` dentro de ${configList}` : " en un archivo de configuración interno";
    const cfgWherePt = configList ? ` dentro de ${configList}` : " em um arquivo de configuração interno";
    findings.push({
      id: "unconfigured_placeholder_in_config",
      where:
        lang === "es"
          ? `Probablemente el fallo está${cfgWhereEs}, que todavía conserva una ruta plantilla sin editar (\`${ph}\`).`
          : lang === "pt"
            ? `Provavelmente a falha está${cfgWherePt}, que ainda mantém um caminho modelo sem edição (\`${ph}\`).`
            : `The failure is likely${cfgWhereEn}, which still contains an unedited placeholder path (\`${ph}\`).`,
      tryNext:
        lang === "es"
          ? `Usando el entorno ya instalado arriba, editá ${configList || "el archivo de configuración interno"} para apuntar \`${ph}\` a tus archivos reales antes de correr.`
          : lang === "pt"
            ? `Usando o ambiente já instalado acima, edite ${configList || "o arquivo de configuração interno"} apontando \`${ph}\` para seus arquivos reais antes de executar.`
            : `Starting from the validated environment above, edit ${configList || "the internal configuration file"} to point \`${ph}\` to your local files before running.`,
    });
  }

  // Signal 2B: Missing helper binary reported in build warnings or exit 127 during run
  const missingHelpers: string[] = [];
  const warnBinRe = /WARNING:\s*([A-Za-z0-9_.-]+)\s+could not be found/gi;
  let wm: RegExpExecArray | null;
  while ((wm = warnBinRe.exec(buildLogText)) !== null) {
    if (wm[1]) missingHelpers.push(wm[1]);
  }
  const exit127Re = /exit status\s*=\s*127\s*:\s*\n*\s*([^\s\n]+)/gi;
  while ((wm = exit127Re.exec(runLogText)) !== null) {
    if (wm[1]) {
      const base = wm[1].split("/").pop();
      if (base) missingHelpers.push(base);
    }
  }
  const cmdNotFoundRe = /(?:line \d+:\s*|:\s*)([A-Za-z0-9_.-]+):\s*command not found/gi;
  while ((wm = cmdNotFoundRe.exec(runLogText)) !== null) {
    if (wm[1]) missingHelpers.push(wm[1]);
  }
  const helpers = uniqueStrings(missingHelpers, 4);
  const firstRunToken = (runCmd.trim().split(/\s+/)[0] ?? "").split("/").pop() ?? "";
  let primaryBinaryMissing = false;
  if (helpers.length > 0) {
    if (firstRunToken && helpers.some((h) => h === firstRunToken)) {
      primaryBinaryMissing = true;
    }
    const hList = helpers.map((h) => `\`${h}\``).join(", ");
    findings.push({
      id: "missing_helper_binary",
      where:
        lang === "es"
          ? `El instalador del repositorio dejó el entorno principal listo, pero omitió ejecutables auxiliares requeridos en ejecución (${hList}).`
          : lang === "pt"
            ? `O instalador do repositório preparou o ambiente principal, mas omitiu executáveis auxiliares exigidos na execução (${hList}).`
            : `The repository's installer prepared the base environment, yet omitted helper executables needed at runtime (${hList}).`,
      tryNext:
        lang === "es"
          ? `Podés instalar ${hList} manualmente (por ejemplo vía \`conda install -c bioconda ${helpers.join(" ")}\`) y verificar sus rutas en \`$PATH\`${configList ? ` o en ${configList}` : ""}.`
          : lang === "pt"
            ? `Você pode instalar ${hList} manualmente (por exemplo com \`conda install -c bioconda ${helpers.join(" ")}\`) e conferir os caminhos no \`$PATH\`${configList ? ` ou em ${configList}` : ""}.`
            : `Install ${hList} manually (for example via \`conda install -c bioconda ${helpers.join(" ")}\`) and verify their paths on \`$PATH\`${configList ? ` or in ${configList}` : ""}.`,
    });
  }

  // Signal 2F: POSIX shell exit 127 when the invoked command uses a path containing '/'
  if (findings.length < 2 && /\[exit\s+127\]/.test(runLogText)) {
    const mSlashExe = runLogText.match(
      /(?:\/bin\/(?:ba)?sh|(?:\b|^)(?:ba)?sh):\s*(?:line \d+:\s*|\d+:\s*)?([^\s:'"`]+\/[^\s:'"`]+):\s*No such file or directory/i,
    );
    if (mSlashExe?.[1]) {
      primaryBinaryMissing = true;
      const invokedPath = stripContainerPrefix(mSlashExe[1]);
      const exeBase = invokedPath.split("/").pop() || invokedPath;
      findings.push({
        id: "missing_invoked_executable",
        where:
          lang === "es"
            ? `El entorno base se construyó sin errores, pero el comando invoca el ejecutable en \`${invokedPath}\` y ese binario no existe en esa ruta (\`exit 127\`), ya sea porque falta el paso que compila \`${exeBase}\` o porque el ejemplo usa una ruta relativa fuera de la raíz del repositorio.`
            : lang === "pt"
              ? `O ambiente base foi construído sem erros, mas o comando invoca o executável em \`${invokedPath}\` e esse binário não existe nesse caminho (\`exit 127\`), seja por faltar a etapa que compila \`${exeBase}\` ou porque o exemplo usa um caminho relativo fora da raiz do repositório.`
              : `The base environment built cleanly, yet the command invokes \`${invokedPath}\` and no binary exists at that path (\`exit 127\`), either because the step compiling \`${exeBase}\` is undocumented or because the example uses a relative path outside the repository root.`,
        tryNext:
          lang === "es"
            ? `Documentá en \`README.md\` el paso que compila o instala \`${exeBase}\` dentro del entorno y actualizá el ejemplo para invocar \`${exeBase}\` desde la raíz del repositorio (o directamente desde \`$PATH\`).`
            : lang === "pt"
              ? `Documente no \`README.md\` a etapa que compila ou instala \`${exeBase}\` no ambiente e atualize o exemplo para invocar \`${exeBase}\` a partir da raiz do repositório (ou diretamente do \`$PATH\`).`
              : `Document in \`README.md\` the step that compiles or installs \`${exeBase}\` into the environment, and update the example to invoke \`${exeBase}\` from the repository root (or directly from \`$PATH\`).`,
      });
    }
  }

  // Signal 2E: The program could not open a file the command names
  const unopened = findUnopenedFile(runLogText);
  if (findings.length < 2 && unopened) {
    findings.push({
      id: "cannot_open_file",
      where:
        lang === "es"
          ? `El programa arrancó y se detuvo porque no pudo abrir \`${unopened}\`. El log no dice si la causa fue la ruta, los permisos o el formato.`
          : lang === "pt"
            ? `O programa iniciou e parou porque não conseguiu abrir \`${unopened}\`. O log não diz se a causa foi o caminho, as permissões ou o formato.`
            : `The program started, then stopped because it could not open \`${unopened}\`. The log does not say whether the path, the permissions or the format was the cause.`,
      tryNext:
        lang === "es"
          ? `Verificá que \`${unopened}\` exista en la ruta que indica el comando documentado (relativa a donde se ejecuta); si el comando lo usa como un valor a completar, reemplazalo por tu propio archivo antes de correr.`
          : lang === "pt"
            ? `Confira se \`${unopened}\` existe no caminho indicado pelo comando documentado (relativo a onde ele é executado); se o comando o usa como um valor a preencher, substitua-o pelo seu próprio arquivo antes de executar.`
            : `Check that \`${unopened}\` exists at the path the documented command gives (relative to where it runs); if the command uses it as a value to fill in, replace it with your own file before running.`,
    });
  }

  // Signal 2C: Explicit missing path/directory reported at runtime
  const mMissingDir = runLogText.match(
    /(?:Output directory|Input directory|Directory|File|InputConfig\s*=)\s*['"`]?([^\s'"`!\n]+)['"`]?\s+does not exist/i,
  );
  const mNoSuch = runLogText.match(/No such file or directory:\s*['"`]?([^\s'"`\n]+)/i);
  const missingRuntimePath = mMissingDir?.[1] ?? mNoSuch?.[1] ?? null;
  if (findings.length < 2 && missingRuntimePath && !missingRuntimePath.startsWith("/etc/")) {
    const cleanMissing = stripContainerPrefix(missingRuntimePath);
    findings.push({
      id: "missing_runtime_path",
      where:
        lang === "es"
          ? `El programa arrancó, pero se detuvo porque la ruta \`${cleanMissing}\` no existe en un clon limpio${configList ? ` (definida en ${configList})` : ""}.`
          : lang === "pt"
            ? `O programa iniciou, mas parou porque o caminho \`${cleanMissing}\` não existe em um clone limpo${configList ? ` (definido em ${configList})` : ""}.`
            : `The program started, then stopped because path \`${cleanMissing}\` does not exist in a clean checkout${configList ? ` (referenced via ${configList})` : ""}.`,
      tryNext:
        lang === "es"
          ? `Con el entorno de arriba ya activo, creá el directorio requerido (\`mkdir -p\`) o actualizá las rutas locales${configList ? ` en ${configList}` : ""} antes de ejecutar.`
          : lang === "pt"
            ? `Com o ambiente acima já ativo, crie o diretório necessário (\`mkdir -p\`) ou atualize os caminhos locais${configList ? ` em ${configList}` : ""} antes de executar.`
            : `With the environment above active, pre-create the missing directory (\`mkdir -p\`) or update local paths${configList ? ` in ${configList}` : ""} before running.`,
    });
  }

  // Signal 2D: Custom config files + wrapper script failure — ONLY when the runtime log explicitly prints a CLI/config/working-directory validation message (never on crashes/segfaults or opaque exits)
  const hasCustomConfigRule = Boolean(
    assisted.adjustments?.some((a) => a.rule_id === "custom_config_diagnostic_run"),
  );
  const cliOrConfigValidationSignal =
    /(?:^|\n)\s*usage:\s|\bunrecognized arguments?\b|\binvalid (?:option|argument|parameter|config|choice)\b|\bmissing required\b|\berror:\s*(?:the following arguments?|argument\s+-)|\b(?:working|current|same)\s+directory\b|\b(?:ConfigError|ValidationError|ArgumentError)\b/i.test(
      runLogText,
    );
  const crashOrSignal =
    /\b(?:segmentation fault|sigsegv|sigabrt|sigbus|bus error|illegal instruction|core dumped|aborted)\b|\[exit 13\d\]/i.test(
      runLogText,
    );
  if (
    findings.length === 0 &&
    (hasCustomConfigRule || configFiles.length > 0) &&
    cliOrConfigValidationSignal &&
    !crashOrSignal
  ) {
    const scriptName = launcher ? `\`${launcher}\`` : (lang === "es" ? "el script principal" : lang === "pt" ? "o script principal" : "the main wrapper script");
    findings.push({
      id: "wrapper_or_config_validation",
      where:
        lang === "es"
          ? `Las dependencias instalaron sin errores y ${scriptName} finalizó tras imprimir un mensaje de validación de argumentos, directorio de trabajo o configuración${configList ? ` (${configList})` : ""}.`
          : lang === "pt"
            ? `As dependências instalaram sem erros e ${scriptName} encerrou após imprimir uma mensagem de validação de argumentos, diretório de trabalho ou configuração${configList ? ` (${configList})` : ""}.`
            : `Dependencies installed cleanly, and ${scriptName} exited after printing a CLI argument, working-directory, or configuration validation message${configList ? ` (${configList})` : ""}.`,
      tryNext:
        lang === "es"
          ? `Partiendo del entorno ya instalado arriba, consultá la ayuda de ${scriptName} (\`-h\`) para confirmar los flags requeridos, completá tus rutas locales${configList ? ` en ${configList}` : ""} y revisá las rutas relativas dentro de ${scriptName} si vuelve a frenar.`
          : lang === "pt"
            ? `Partindo do ambiente já instalado acima, consulte a ajuda de ${scriptName} (\`-h\`) para confirmar as flags exigidas, preencha seus caminhos locais${configList ? ` em ${configList}` : ""} e revise os caminhos relativos dentro de ${scriptName} se parar novamente.`
            : `Starting from the environment installed above, check ${scriptName} \`-h\` for required flags, fill in your local paths${configList ? ` in ${configList}` : ""}, and inspect relative sub-script paths inside ${scriptName} if it stops again.`,
    });
  }

  return { installPassed, primaryBinaryMissing, findings: findings.slice(0, 2) };
}
