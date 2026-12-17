import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import RuntimePluginPropertyPanel from '../RuntimePluginPropertyPanel';

const schema = { type: 'object', properties: { label: { type: 'string', title: 'Label' } } };
const kind = {
  kind: 'plugin:acme.badge',
  current: { name: 'Badge', version: '1.1.0', propsSchema: schema },
};
const layerAt = (version: string, label: string) => ({
  id: 'badge-1',
  plugin: { id: 'acme.badge', version, sha256: 'a'.repeat(64) },
  props: { label },
});

const mocks = vi.hoisted(() => ({
  layer: null as unknown as ReturnType<typeof layerAt>,
  applyProps: vi.fn(),
}));

vi.mock('../useSelectedRuntimeLayer', () => ({
  useSelectedRuntimeLayer: () => ({
    layoutId: 'board',
    layer: mocks.layer,
    kind,
    editable: { ok: true, props: mocks.layer.props },
    applyProps: mocks.applyProps,
  }),
}));
vi.mock('@/components/artwork/editor/panels/shared/PropertyPanelShell', () => ({
  default: ({ designTab }: { designTab: React.ReactNode }) => <div>{designTab}</div>,
}));
vi.mock('@/components/artwork/editor/panels/shared/AppearancesSection', () => ({
  default: () => null,
}));
vi.mock('@/components/artwork/editor/panels/shared/MultiTransformSection', () => ({
  default: () => null,
}));
vi.mock('@/hooks/artwork/editor/useArtworkPropertySelection', () => ({
  useArtworkPropertySelection: () => ({ isMulti: false, commonKind: null }),
}));
vi.mock('../RuntimePluginPersonalize', () => ({ RuntimePluginPersonalizeTab: () => null }));

describe('RuntimePluginPropertyPanel', () => {
  it('keeps the field focused when the first edit moves an old layer to the current version', () => {
    mocks.layer = layerAt('1.0.0', 'Old');
    mocks.applyProps.mockImplementation((props: { label: string }) => {
      mocks.layer = layerAt('1.1.0', props.label);
      return null;
    });
    const { rerender } = render(<RuntimePluginPropertyPanel />);
    const field = screen.getByRole('textbox', { name: 'Label' });
    field.focus();

    fireEvent.change(field, { target: { value: 'Old!' } });
    rerender(<RuntimePluginPropertyPanel />);

    expect(screen.getByRole('textbox', { name: 'Label' })).toBe(field);
    expect(document.activeElement).toBe(field);
    expect(field).toHaveValue('Old!');
  });
});
