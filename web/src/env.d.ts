declare namespace App {
  interface Locals {
    reportEvidence?: {
      catalog: import('./lib/evidence').EvidenceCatalog;
      labels: import('./content/report-script').ReportUiCopy['evidencePanel'];
    };
  }
}
