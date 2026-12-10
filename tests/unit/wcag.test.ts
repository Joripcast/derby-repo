import { describe, expect, it } from 'vitest';
import { evaluateWcagBadge, normalizeHex } from '@/lib/wcag';

describe('WCAG Luminance & Contrast Math', () => {
  it('selects dark slate ink on bright amber-gold / light backgrounds', () => {
    const res = evaluateWcagBadge('#FCD34D');
    expect(res.inkHex).toBe('#0F172A');
    expect(res.contrastRatio).toBeGreaterThanOrEqual(7);
    expect(res.level).toBe('AAA');
  });

  it('selects crisp off-white ink on deep petrol teal / cerulean', () => {
    const preston = evaluateWcagBadge('#0A7B83');
    expect(preston.inkHex).toBe('#F8FAFC');
    expect(preston.contrastRatio).toBeGreaterThanOrEqual(4.5);
    expect(['AA', 'AAA']).toContain(preston.level);
  });

  it('normalizes lowercase hex and rejects invalid strings', () => {
    expect(normalizeHex('d97706')).toBe('#D97706');
    expect(() => normalizeHex('#12345')).toThrow('INVALID_HEX');
  });
});
