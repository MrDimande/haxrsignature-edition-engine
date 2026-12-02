import fs from "node:fs";
import path from "node:path";
import {
  buildMemoriesCanonicalUrl,
  renderMemoriesQrPng,
  renderMemoriesQrSvg,
  verifyQrPngAndSvgIntegrity,
} from "../lib/memories/qr";

async function main() {
  const slug = "neidyejosewedding";
  const targetUrl = buildMemoriesCanonicalUrl(slug);
  const outDir = path.join(process.cwd(), "docs", "plus-memories", "qr");
  fs.mkdirSync(outDir, { recursive: true });

  const svg = await renderMemoriesQrSvg(slug);
  const png = await renderMemoriesQrPng(slug);

  const verification = verifyQrPngAndSvgIntegrity(svg, png, targetUrl);
  if (!verification.ok) {
    throw new Error(`Falha na verificação independente do QR Code: ${JSON.stringify(verification)}`);
  }

  const svgPath = path.join(outDir, "neidyejosewedding-memorias-geral.svg");
  const pngPath = path.join(outDir, "neidyejosewedding-memorias-geral.png");
  const cardPath = path.join(outDir, "cartao-mesa-neidy-jose.html");

  fs.writeFileSync(svgPath, svg, "utf8");
  fs.writeFileSync(pngPath, png);

  const htmlCard = `<!DOCTYPE html>
<html lang="pt-MZ">
<head>
  <meta charset="utf-8" />
  <title>Cartão de Mesa Plus Memories — Neidy Marino &amp; José Mateus</title>
  <style>
    @page { size: A6 portrait; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "Georgia", serif;
      background: #F5F7F4;
      color: #0A211A;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 24px;
    }
    .card {
      width: 105mm;
      min-height: 148mm;
      background: #FCFDFC;
      border: 1.5px solid #CBB994;
      padding: 10mm 9mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      text-align: center;
      box-shadow: 0 12px 30px rgba(10, 33, 26, 0.08);
    }
    .eyebrow {
      font-size: 7.5pt;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: #2D5A4C;
      margin-bottom: 3mm;
    }
    h1 {
      font-size: 16pt;
      font-weight: 400;
      letter-spacing: 0.04em;
      color: #0A211A;
      margin-bottom: 1.5mm;
    }
    .verse {
      font-size: 8.5pt;
      font-style: italic;
      color: #4A5E56;
      margin-bottom: 4mm;
    }
    .rule {
      width: 28mm;
      height: 1px;
      background: #CBB994;
      margin: 2.5mm auto 4mm;
    }
    .lead {
      font-size: 9pt;
      line-height: 1.45;
      color: #0A211A;
      max-width: 82mm;
      margin-bottom: 4mm;
    }
    .qr-wrap {
      width: 52mm;
      height: 52mm;
      border: 1px solid rgba(203, 185, 148, 0.6);
      padding: 2mm;
      background: #FCFDFC;
    }
    .qr-wrap svg {
      width: 100%;
      height: 100%;
      display: block;
    }
    .url {
      font-family: "Courier New", monospace;
      font-size: 7pt;
      color: #3B6456;
      margin-top: 3mm;
    }
    .footer {
      font-size: 7pt;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: #4A5E56;
      margin-top: 4mm;
    }
    @media print {
      body { background: #FFF; padding: 0; }
      .card { box-shadow: none; }
    }
  </style>
</head>
<body>
  <article class="card">
    <div>
      <p class="eyebrow">HAXR PLUS MEMORIES · EU ESPIO…</p>
      <h1>Neidy Marino &amp; José Mateus</h1>
      <p class="verse">O Vínculo da Perfeição · Colossenses 3:14</p>
      <div class="rule"></div>
      <p class="lead">
        Ajude-nos a guardar este dia através dos seus olhos.<br />
        Aponte a câmara para o código abaixo e partilhe fotografias e pequenos vídeos no nosso álbum privado.
      </p>
    </div>

    <div class="qr-wrap">
      ${svg}
    </div>

    <div>
      <p class="url">${targetUrl}</p>
      <p class="footer">05 · XII · 2026 · Espaço Águia, Marracuene</p>
    </div>
  </article>
</body>
</html>
`;
  fs.writeFileSync(cardPath, htmlCard, "utf8");

  console.log("QR Code oficial gerado e verificado:", {
    targetUrl,
    svgBytes: Buffer.byteLength(svg, "utf8"),
    pngBytes: png.byteLength,
    verification,
  });
}

void main();
