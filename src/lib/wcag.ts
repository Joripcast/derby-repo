export interface WcagContrastResult {
  hex: string;
  luminance: number;
  inkHex: '#0F172A' | '#F8FAFC';
  contrastRatio: number;
  level: 'AAA' | 'AA' | 'FAIL';
}

const HEX_REGEX = /^#([0-9A-Fa-f]{6})$/;

export function normalizeHex(input: string): string {
  const trimmed = input.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!HEX_REGEX.test(withHash)) {
    throw new Error(`INVALID_HEX: "${input}" must be a 6-digit #RRGGBB color.`);
  }
  return withHash.toUpperCase();
}

function linearizeChannel(channel8Bit: number): number {
  const srgb = channel8Bit / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const norm = normalizeHex(hex);
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

export function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Automatically selects crisp off-white (#F8FAFC) or deep slate (#0F172A) ink
 * to maximize WCAG AA/AAA readability for any division/topic HEX tag.
 */
export function evaluateWcagBadge(hexInput: string): WcagContrastResult {
  const hex = normalizeHex(hexInput);
  const bgLum = relativeLuminance(hex);
  const darkLum = relativeLuminance('#0F172A');
  const lightLum = relativeLuminance('#F8FAFC');

  const darkRatio = contrastRatio(bgLum, darkLum);
  const lightRatio = contrastRatio(bgLum, lightLum);

  const inkHex = darkRatio >= lightRatio ? '#0F172A' : '#F8FAFC';
  const bestRatio = Math.max(darkRatio, lightRatio);
  const level: WcagContrastResult['level'] =
    bestRatio >= 7 ? 'AAA' : bestRatio >= 4.5 ? 'AA' : 'FAIL';

  return {
    hex,
    luminance: Number(bgLum.toFixed(4)),
    inkHex,
    contrastRatio: bestRatio,
    level,
  };
}
