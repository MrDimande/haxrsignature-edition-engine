import { runMemoriesExport } from "../lib/memories/local-export-cli";

runMemoriesExport(process.argv.slice(2)).then(
  (code) => { process.exitCode = code; },
  () => {
    console.error("Falha local na exportação. Consulte o runbook.");
    process.exitCode = 1;
  },
);
