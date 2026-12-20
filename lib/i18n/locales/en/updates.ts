export default {
updates: {
  title: "Updates",
  lead: "What changed on STRhub: new sections and the versions of the data sources the site uses.",
  badge: {
    new: "New",
    updated: "Updated",
  },
  changes: "See changes",
  footerLink: "Updates",
  entries: {
    "fssg-v7": {
      title: "Data updated to FSSG v7.0 (STRidER)",
      status: "Data follow FSSG v7.0 from STRidER, updated on {date}.",
      points: {
        fssg: "[Marker pages](/catalog) and the [STR Motif Explorer](/tools/str-motif-explorer) now use data extracted from FSSG v7.0, the current version of the [STRidER Forensic STR Sequence Guide](https://strider.online/nomenclature). The ISFG minimum ranges, CE designations and STRNaming templates of the loci on STRhub are the same as in the previous version.",
        kits: "The commercial kit ranges shown on marker pages (for example [D13S317](/marker/d13s317)) follow FSSG v7.0 and now include ForenSeq UAS v2.7 and the IDseek kits.",
        variants: "New on marker pages: a table of the known variants in each locus and its flanks, with gnomAD v4.1.0 frequencies by population, as listed in FSSG v7.0. The [STR Motif Explorer](/tools/str-motif-explorer) links to the table of the selected marker.",
        names: "The Variant Alleles tab of each marker (for example [CSF1PO](/marker/csf1po)) now states in visible text how STRhub generated the STRNaming names of the STRbase sequences.",
        strbase: "The STRbase copy included in STRhub was compared with [STRbase online](https://strbase.nist.gov/), record by record, and is identical. The date of the comparison is shown under each Variant Alleles table.",
      },
    },
    verified: {
      title: "STRhub Verified is available",
      status: "STRhub Verified is available since {date}.",
      points: {
        what: "[STRhub Verified](/verified) runs STR analysis software in a container, starting from its public repository, and publishes an audit report of its installation and end-to-end execution.",
        how: "Before verifying a tool, check that its documentation meets the [documentation requirements](/verified/requirements). [How to read a result](/verified/how-to-read) explains each part of the report.",
        submit: "Anyone can [submit a tool](/verified/submit). When the automated verification cannot run, a manual verification by the STRhub team can be requested.",
        scope: "A stopped automated check does not mean the tool does not work. Verified does not evaluate genotype concordance and is not evidence of fitness for forensic casework.",
      },
    },
  },
},
} as const
