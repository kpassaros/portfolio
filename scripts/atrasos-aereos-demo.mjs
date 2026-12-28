// Monta public/projects/atrasos-aereos/demo/data.js com os resultados e as consultas do kit.
// Uso: node scripts/atrasos-aereos-demo.mjs. O audit confere se a cópia publicada está em dia.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const kit = 'kits/atrasos-aereos';
export const output = 'public/projects/atrasos-aereos/demo/data.js';
const read = (file) => fs.readFileSync(`${kit}/${file}`, 'utf8').replace(/\r\n?/g, '\n').trim();

export function buildData() {
  const data = {
    painel: read('resultados/ouro_painel.csv'),
    companhias: read('resultados/ouro_companhia_comparavel.csv'),
    domino: read('resultados/ouro_efeito_domino.csv'),
    tempo: read('resultados/ouro_atraso_por_tempo.csv'),
    regras: read('resultados/qualidade_regras.csv'),
    sql: {
      hora: read('sql/ouro/04_atraso_por_hora.sql'),
      companhias: read('sql/ouro/05_companhia_comparavel.sql'),
      domino: read('sql/ouro/06_efeito_domino.sql'),
      tempo: read('sql/ouro/07_atraso_por_tempo.sql'),
      regras: read('sql/qualidade/01_regras.sql')
    }
  };
  return `window.ATRASOS = ${JSON.stringify(data, null, 1)};\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) fs.writeFileSync(output, buildData());
