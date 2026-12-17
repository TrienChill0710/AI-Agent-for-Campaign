'use client';

import type React from 'react';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import ArtworkTransformSection from '@/components/artwork/editor/panels/shared/MultiTransformSection';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import PropsSchemaForm from './PropsSchemaForm';
import { RuntimePluginPersonalizeTab } from './RuntimePluginPersonalize';
import { useSelectedRuntimeLayer } from './useSelectedRuntimeLayer';

const stopCanvasPointerDown = (event: { stopPropagation: () => void }) => event.stopPropagation();

/** The plugin's own settings, from its current version's schema. */
function RuntimePluginSettings(): React.ReactElement | null {
  const { layer, kind, editable, applyProps } = useSelectedRuntimeLayer();
  if (!layer || !kind || !editable) return null;
  if (!editable.ok) {
    return (
      <PanelSection title='Settings'>
        <p className='t12-regular text-(--content-neutral-medium)'>
          This layer was made with a version of {kind.current.name} this editor cannot edit (
          {layer.plugin.version}).
        </p>
      </PanelSection>
    );
  }
  const isOlder = layer.plugin.version !== kind.current.version;
  return (
    <PanelSection title='Settings'>
      <div className='flex flex-col gap-3' onPointerDown={stopCanvasPointerDown}>
        {isOlder ? (
          <p className='t12-regular text-(--content-neutral-medium)'>
            Made with version {layer.plugin.version}. Changing a setting updates it to{' '}
            {kind.current.version}.
          </p>
        ) : null}
        <PropsSchemaForm
          // Another layer starts the fields again. Not the version: the first edit of an old
          // layer upgrades it, and remounting then would drop the field being typed in.
          key={layer.id}
          schema={kind.current.propsSchema}
          value={editable.props}
          onChange={applyProps}
        />
      </div>
    </PanelSection>
  );
}

/**
 * The property panel of every runtime plugin kind: the common transform and appearance
 * sections, then the plugin's settings built from its schema. Titled with the manifest's
 * name, rendered as text.
 */
export default function RuntimePluginPropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();
  const { kind } = useSelectedRuntimeLayer();
  const title = kind?.current.name ?? 'Plugin';

  return (
    <PropertyPanelShell
      title={title}
      ariaLabel={`${title} properties`}
      isMulti={isMulti && commonKind === kind?.kind}
      designTab={
        <>
          <ArtworkTransformSection />
          <AppearancesSection />
          <RuntimePluginSettings />
        </>
      }
      multiDesignTab={
        <>
          <ArtworkTransformSection />
          <AppearancesSection />
        </>
      }
      personalizeTab={<RuntimePluginPersonalizeTab />}
    />
  );
}
