import { describe, expect, it } from 'vitest';
import { inspectVectorSource, normaliseVectorFile } from '@/lib/artwork/vectorSource';

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

describe('inspectVectorSource', () => {
  it("reads the natural size from the SVG's own attributes", async () => {
    expect(await inspectVectorSource(`<svg ${SVG_NS} viewBox="0 0 300 150"><path/></svg>`)).toEqual(
      { size: { width: 300, height: 150 } },
    );
  });

  it('accepts an SVG without a size, leaving the size to the caller', async () => {
    expect(await inspectVectorSource(`<svg ${SVG_NS}><path/></svg>`)).toEqual({ size: null });
  });

  it('rejects markup that is not SVG', async () => {
    expect(await inspectVectorSource('<html><body/></html>')).toBeNull();
    expect(await inspectVectorSource('<svg')).toBeNull();
  });
});

describe('normaliseVectorFile', () => {
  it('returns the normalised SVG to store, with its size and colour type', async () => {
    const file = new File(
      [
        `<svg ${SVG_NS} width="2in" height="1in" onload="x()"><style>.a{fill:#f00}</style><script>x()</script><path class="a" d="M0 0h1v1z"/></svg>`,
      ],
      'logo.svg',
      { type: 'image/svg+xml' },
    );

    const result = await normaliseVectorFile(file);

    expect(result?.vector).toMatchObject({ width: 192, height: 96, isSingleColour: true });
    expect(result?.file.name).toBe('logo.svg');
    expect(result?.file.type).toBe('image/svg+xml');
    const stored = await result?.file.text();
    expect(stored).toContain('viewBox="0 0 192 96"');
    expect(stored).toContain('fill="#f00"');
    expect(stored).not.toContain('<script');
    expect(stored).not.toContain('onload');
  });

  it('returns null for a file that is not a sized SVG', async () => {
    const unsized = new File([`<svg ${SVG_NS}/>`], 'a.svg', { type: 'image/svg+xml' });
    expect(await normaliseVectorFile(unsized)).toBeNull();
  });
});
