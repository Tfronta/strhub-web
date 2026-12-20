export default {
updates: {
  title: "Novidades",
  lead: "O que mudou no STRhub: seções novas e versões das fontes de dados que o site usa.",
  badge: {
    new: "Novo",
    updated: "Atualizado",
  },
  changes: "Ver mudanças",
  footerLink: "Novidades",
  entries: {
    "fssg-v7": {
      title: "Dados atualizados para o FSSG v7.0 (STRidER)",
      status: "Os dados seguem o FSSG v7.0 do STRidER, atualizados em {date}.",
      points: {
        fssg: "As [páginas de marcador](/catalog) e o [STR Motif Explorer](/tools/str-motif-explorer) usam agora dados extraídos do FSSG v7.0, a versão vigente do [Forensic STR Sequence Guide do STRidER](https://strider.online/nomenclature). Os ISFG minimum ranges, as designações CE e os modelos STRNaming dos loci do STRhub são os mesmos da versão anterior.",
        kits: "Os intervalos dos kits comerciais mostrados nas páginas de marcador (por exemplo [D13S317](/marker/d13s317)) seguem o FSSG v7.0 e agora incluem o ForenSeq UAS v2.7 e os kits IDseek.",
        variants: "Novo nas páginas de marcador: uma tabela com as variantes conhecidas em cada locus e nas regiões flanqueadoras, com frequências do gnomAD v4.1.0 por população, como constam no FSSG v7.0. O [STR Motif Explorer](/tools/str-motif-explorer) leva à tabela do marcador escolhido.",
        names: "A aba Variant Alleles de cada marcador (por exemplo [CSF1PO](/marker/csf1po)) agora explica em texto visível como o STRhub gerou os nomes STRNaming das sequências do STRbase.",
        strbase: "A cópia do STRbase incluída no STRhub foi comparada com o [STRbase online](https://strbase.nist.gov/), registro por registro, e é idêntica. A data da comparação aparece abaixo de cada tabela de Variant Alleles.",
      },
    },
    verified: {
      title: "O STRhub Verified está disponível",
      status: "O STRhub Verified está disponível desde {date}.",
      points: {
        what: "O [STRhub Verified](/verified) executa software de análise de STR em um contêiner, a partir do repositório público, e publica um relatório auditável da instalação e da execução de ponta a ponta.",
        how: "Antes de verificar uma ferramenta, confira se a documentação atende aos [requisitos de documentação](/verified/requirements). [Como ler um resultado](/verified/how-to-read) explica cada parte do relatório.",
        submit: "Qualquer pessoa pode [enviar uma ferramenta](/verified/submit). Quando a verificação automática não pode rodar, é possível pedir uma verificação manual à equipe do STRhub.",
        scope: "Uma checagem automática interrompida não significa que a ferramenta não funcione. O Verified não avalia a concordância de genótipos nem é evidência de aptidão para casuística forense.",
      },
    },
  },
},
} as const
