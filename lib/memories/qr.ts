import { inflateSync } from "node:zlib";
import QRCode from "qrcode";
import { resolveMemoriesConfig } from "./config";
import { getMemoriesEventProfile } from "./events/registry";

const DEFAULT_CANONICAL_EDITION_ORIGIN = "https://edition.haxrsignature.com";

export function buildMemoriesCanonicalUrl(
  slug: string,
  tableId?: string,
  baseUrl: string = DEFAULT_CANONICAL_EDITION_ORIGIN
): string {
  const config = resolveMemoriesConfig(slug);
  if (!config) {
    throw new Error(`Evento '${slug}' não possui Plus Memories activo.`);
  }

  const normalizedBase = baseUrl.trim().replace(/\/+$/, "");
  const canonicalPath = `${normalizedBase}/${config.invitationSlug}/memorias`;

  if (tableId !== undefined && tableId.trim() !== "") {
    const trimmedTable = tableId.trim();
    if (config.tablePolicy === "none") {
      throw new Error(
        `O evento '${config.invitationSlug}' não tem listagem de mesas configurada.`
      );
    }
    if (config.tablePolicy === "whitelist" && !config.tableIds.includes(trimmedTable)) {
      throw new Error(`Mesa '${trimmedTable}' inválida para '${config.invitationSlug}'.`);
    }
    return `${canonicalPath}?mesa=${encodeURIComponent(trimmedTable)}`;
  }

  return canonicalPath;
}

function resolveQrColors(slug: string): { dark: string; light: string } {
  const profile = getMemoriesEventProfile(slug);
  if (!profile) {
    return { dark: "#0A211AFF", light: "#FCFDFCFF" };
  }
  const toHex8 = (hex: string) =>
    hex.startsWith("#") && hex.length === 7 ? `${hex}FF` : hex;
  return {
    dark: toHex8(profile.theme.accentBg),
    light: toHex8(profile.theme.surfaceBg),
  };
}

export async function renderMemoriesQrSvg(
  slug: string,
  tableId?: string,
  baseUrl?: string
): Promise<string> {
  const url = buildMemoriesCanonicalUrl(slug, tableId, baseUrl);
  const colors = resolveQrColors(slug);
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "Q",
    margin: 4,
    width: 1024,
    color: colors,
  });
}

export async function renderMemoriesQrPng(
  slug: string,
  tableId?: string,
  baseUrl?: string
): Promise<Buffer> {
  const url = buildMemoriesCanonicalUrl(slug, tableId, baseUrl);
  const colors = resolveQrColors(slug);
  return QRCode.toBuffer(url, {
    type: "png",
    errorCorrectionLevel: "Q",
    margin: 4,
    width: 1024,
    color: colors,
  });
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngLuminance(png: Buffer): {
  width: number;
  height: number;
  luma: Uint8Array;
} {
  const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (png.length < 33 || !png.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error("Assinatura PNG inválida.");
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  const palette: Array<[number, number, number]> = [];
  const idatChunks: Buffer[] = [];

  while (offset + 8 <= png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.subarray(offset + 4, offset + 8).toString("ascii");
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > png.length) break;

    const chunk = png.subarray(dataStart, dataEnd);
    if (type === "IHDR") {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      bitDepth = chunk[8];
      colorType = chunk[9];
    } else if (type === "PLTE") {
      for (let i = 0; i + 2 < chunk.length; i += 3) {
        palette.push([chunk[i], chunk[i + 1], chunk[i + 2]]);
      }
    } else if (type === "IDAT") {
      idatChunks.push(chunk);
    } else if (type === "IEND") {
      break;
    }

    offset = dataEnd + 4;
  }

  if (width <= 0 || height <= 0 || idatChunks.length === 0) {
    throw new Error("Chunks PNG incompletos.");
  }

  const raw = inflateSync(Buffer.concat(idatChunks));
  const channels =
    colorType === 0
      ? 1
      : colorType === 2
        ? 3
        : colorType === 3
          ? 1
          : colorType === 4
            ? 2
            : colorType === 6
              ? 4
              : 1;
  const bpp = Math.max(1, Math.ceil((channels * bitDepth) / 8));
  const scanlineBytes = Math.ceil((width * channels * bitDepth) / 8);

  const unfiltered = Buffer.alloc(height * scanlineBytes);
  let inPos = 0;

  for (let y = 0; y < height; y++) {
    const filter = raw[inPos++];
    const rowStart = y * scanlineBytes;
    const prevRowStart = (y - 1) * scanlineBytes;

    for (let x = 0; x < scanlineBytes; x++) {
      const xByte = raw[inPos++];
      const a = x >= bpp ? unfiltered[rowStart + x - bpp] : 0;
      const b = y > 0 ? unfiltered[prevRowStart + x] : 0;
      const c = y > 0 && x >= bpp ? unfiltered[prevRowStart + x - bpp] : 0;

      let val = xByte;
      if (filter === 1) val = (xByte + a) & 0xff;
      else if (filter === 2) val = (xByte + b) & 0xff;
      else if (filter === 3) val = (xByte + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) val = (xByte + paethPredictor(a, b, c)) & 0xff;

      unfiltered[rowStart + x] = val;
    }
  }

  const luma = new Uint8Array(width * height);
  const rgbLuma = (r: number, g: number, b: number) =>
    Math.round(0.299 * r + 0.587 * g + 0.114 * b);

  for (let y = 0; y < height; y++) {
    const rowStart = y * scanlineBytes;
    for (let x = 0; x < width; x++) {
      let lum = 255;
      if (colorType === 3 && bitDepth <= 8) {
        const pixelsPerByte = 8 / bitDepth;
        const byteVal = unfiltered[rowStart + Math.floor(x / pixelsPerByte)];
        const shift = 8 - bitDepth - (x % pixelsPerByte) * bitDepth;
        const idx = (byteVal >> shift) & ((1 << bitDepth) - 1);
        const rgb = palette[idx];
        lum = rgb ? rgbLuma(rgb[0], rgb[1], rgb[2]) : 255;
      } else if (colorType === 0 && bitDepth <= 8) {
        const pixelsPerByte = 8 / bitDepth;
        const byteVal = unfiltered[rowStart + Math.floor(x / pixelsPerByte)];
        const shift = 8 - bitDepth - (x % pixelsPerByte) * bitDepth;
        const maxVal = (1 << bitDepth) - 1;
        const v = (byteVal >> shift) & maxVal;
        lum = Math.round((v / maxVal) * 255);
      } else {
        const px = rowStart + x * channels;
        if (channels >= 3) {
          lum = rgbLuma(unfiltered[px], unfiltered[px + 1], unfiltered[px + 2]);
        } else {
          lum = unfiltered[px];
        }
      }
      luma[y * width + x] = lum;
    }
  }

  return { width, height, luma };
}

export interface QrIntegrityVerification {
  ok: boolean;
  width: number;
  height: number;
  moduleCount: number;
  quietZoneModules: number;
  finderPatternsValid: boolean;
  moduleMatchRatio: number;
}

/**
 * Verificação independente de integridade sobre o PNG e SVG reais em memória/disco:
 * descompacta scanlines PNG, mede a quiet zone, valida finder patterns 7x7 e
 * confronta cada célula amostrada contra a matriz QR gerada para o URL alvo.
 */
export function verifyQrPngAndSvgIntegrity(
  svgString: string,
  pngBuffer: Buffer,
  expectedUrl: string
): QrIntegrityVerification {
  if (!svgString.includes("<svg") || !svgString.includes("viewBox=")) {
    throw new Error("SVG QR inválido.");
  }

  const { width, height, luma } = decodePngLuminance(pngBuffer);
  let minLum = 255;
  let maxLum = 0;
  for (let i = 0; i < luma.length; i++) {
    if (luma[i] < minLum) minLum = luma[i];
    if (luma[i] > maxLum) maxLum = luma[i];
  }
  const threshold = (minLum + maxLum) / 2;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (luma[y * width + x] < threshold) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  const expectedQr = QRCode.create(expectedUrl, { errorCorrectionLevel: "Q" });
  const n = expectedQr.modules.size;
  const codeWidthPx = maxX - minX + 1;
  const codeHeightPx = maxY - minY + 1;
  const moduleW = codeWidthPx / n;
  const moduleH = codeHeightPx / n;

  const minMarginPx = Math.min(minX, minY, width - 1 - maxX, height - 1 - maxY);
  const quietZoneModules = Number((minMarginPx / Math.max(moduleW, moduleH)).toFixed(2));

  let matched = 0;
  const sampledGrid: boolean[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => false)
  );

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const px = Math.min(width - 1, Math.max(0, Math.round(minX + (c + 0.5) * moduleW)));
      const py = Math.min(height - 1, Math.max(0, Math.round(minY + (r + 0.5) * moduleH)));
      const isDark = luma[py * width + px] < threshold;
      sampledGrid[r][c] = isDark;
      const expectedDark = expectedQr.modules.get(r, c) === 1;
      if (isDark === expectedDark) matched++;
    }
  }

  const checkFinderAt = (startR: number, startC: number) => {
    for (let dr = 0; dr < 7; dr++) {
      for (let dc = 0; dc < 7; dc++) {
        const shouldBeDark =
          dr === 0 ||
          dr === 6 ||
          dc === 0 ||
          dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
        if (sampledGrid[startR + dr][startC + dc] !== shouldBeDark) return false;
      }
    }
    return true;
  };

  const finderPatternsValid =
    checkFinderAt(0, 0) && checkFinderAt(0, n - 7) && checkFinderAt(n - 7, 0);
  const moduleMatchRatio = matched / (n * n);

  return {
    ok: quietZoneModules >= 3.9 && finderPatternsValid && moduleMatchRatio === 1,
    width,
    height,
    moduleCount: n,
    quietZoneModules,
    finderPatternsValid,
    moduleMatchRatio,
  };
}
