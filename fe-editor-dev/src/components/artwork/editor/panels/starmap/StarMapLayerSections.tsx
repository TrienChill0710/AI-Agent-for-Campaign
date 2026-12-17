'use client';

import type React from 'react';
import { PanelSection, SectionToggleButton } from '@/components/artwork/editor/panels/shared';
import { aggregate, isMixed } from '@/components/artwork/editor/panels/shared/mixed';
import {
  patchStarMapConfig,
  patchStarMapElementStyle,
  setStarMapElementEnabled,
} from '@makeit-pod/core/artwork/layers/starmap/commands';
import type {
  StarMapElementStyleKey,
  StarMapElementStyles,
} from '@makeit-pod/core/artwork/layers/starmap/engine/types';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import StarMapColorField from './StarMapColorField';
import StarMapSliderField from './StarMapSliderField';
import type { useStarMapUpdate } from './useStarMapUpdate';

const LINE_WIDTH_MIN = 0;
const LINE_WIDTH_MAX = 10;

type ElementSection = {
  id: string;
  styleKey: StarMapElementStyleKey;
  title: string;
  fixedOpacity?: boolean;
};

const ELEMENT_SECTIONS: ElementSection[] = [
  { id: 'stars', styleKey: 'stars', title: 'Stars' },
  { id: 'milky-way', styleKey: 'milkyWay', title: 'Milky way', fixedOpacity: true },
  { id: 'constellation', styleKey: 'constellation', title: 'Constellation' },
  { id: 'graticule', styleKey: 'graticule', title: 'Graticule' },
  { id: 'atmosphere', styleKey: 'atmosphere', title: 'Atmosphere' },
];

/** A section rule that takes no height: the design draws it inside the section above. */
export function StarMapDivider(): React.ReactElement {
  return <div className='-mt-px border-t border-(--border-neutral-light)' />;
}

const elementEnabled = (layer: ArtworkStarMapLayer, id: string) =>
  layer.starMap.elements.find((element) => element.id === id)?.enabled ?? false;

type StarMapTarget = ReturnType<typeof useStarMapUpdate>;

export function StarMapSkyBackgroundSection({
  target: { layer, layers, update },
}: {
  target: StarMapTarget;
}): React.ReactElement | null {
  if (!layer) return null;
  const {
    skyBackgroundEnabled: enabled,
    skyBackgroundColor,
    skyBackgroundOpacity,
    skyBackgroundMode,
    skyBackgroundGradient,
  } = layer.starMap;
  const multi = layers.length > 1;

  return (
    <PanelSection
      title='Sky background'
      expanded={enabled}
      onCollapsedClick={() => update((l) => patchStarMapConfig(l, { skyBackgroundEnabled: true }))}
      action={
        <SectionToggleButton
          expanded={enabled}
          muteCollapsed={false}
          label={enabled ? 'Remove sky background' : 'Add sky background'}
          onClick={() => update((l) => patchStarMapConfig(l, { skyBackgroundEnabled: !enabled }))}
        />
      }
    >
      {enabled ? (
        <div className='flex flex-col gap-4'>
          <StarMapColorField
            label='Sky background'
            hex={skyBackgroundColor}
            opacity={skyBackgroundOpacity}
            mixed={multi && isMixed(aggregate(layers, (l) => l.starMap.skyBackgroundColor))}
            fill={{
              mode: skyBackgroundMode,
              gradient: skyBackgroundGradient,
              onModeChange: (mode) =>
                update((l) => patchStarMapConfig(l, { skyBackgroundMode: mode })),
              onGradientChange: (gradient) =>
                update((l) =>
                  patchStarMapConfig(l, {
                    skyBackgroundGradient: gradient,
                    skyBackgroundMode: 'gradient',
                  }),
                ),
            }}
            onChange={(color) =>
              update((l) =>
                patchStarMapConfig(l, {
                  skyBackgroundColor: color.hex,
                  skyBackgroundOpacity: Math.round(color.alpha ?? 100),
                  skyBackgroundMode: 'solid',
                }),
              )
            }
          />
          <StarMapSliderField
            label='Opacity'
            value={skyBackgroundOpacity}
            onChange={(value) =>
              update((l) => patchStarMapConfig(l, { skyBackgroundOpacity: Math.round(value) }))
            }
          />
        </div>
      ) : null}
    </PanelSection>
  );
}

function StarMapElementSection({
  section,
  layer,
  update,
}: {
  section: ElementSection;
  layer: ArtworkStarMapLayer;
  update: StarMapTarget['update'];
}): React.ReactElement {
  const enabled = elementEnabled(layer, section.id);
  const style = layer.starMap.elementStyles[section.styleKey];
  const patchStyle = (patch: Partial<StarMapElementStyles[StarMapElementStyleKey]>) =>
    update((l) => patchStarMapElementStyle(l, section.styleKey, patch));

  return (
    <PanelSection
      title={section.title}
      expanded={enabled}
      onCollapsedClick={() => update((l) => setStarMapElementEnabled(l, section.id, true))}
      action={
        <SectionToggleButton
          expanded={enabled}
          muteCollapsed={false}
          label={`${enabled ? 'Remove' : 'Add'} ${section.title.toLowerCase()}`}
          onClick={() => update((l) => setStarMapElementEnabled(l, section.id, !enabled))}
        />
      }
    >
      {enabled ? (
        <div className='flex flex-col gap-4'>
          <StarMapColorField
            label={section.title}
            hex={style.color}
            opacity={style.opacity}
            fill={{
              mode: style.mode,
              gradient: style.gradient,
              onModeChange: (mode) => patchStyle({ mode }),
              onGradientChange: (gradient) => patchStyle({ gradient, mode: 'gradient' }),
            }}
            onChange={(color) =>
              patchStyle(
                section.fixedOpacity
                  ? { color: color.hex, mode: 'solid' }
                  : { color: color.hex, opacity: Math.round(color.alpha ?? 100), mode: 'solid' },
              )
            }
          />
          {'complexity' in style ? (
            <StarMapSliderField
              label='Complexity'
              value={style.complexity}
              onChange={(value) => patchStyle({ complexity: Math.round(value) })}
            />
          ) : null}
          {'width' in style ? (
            <StarMapSliderField
              label='Width'
              value={style.width}
              min={LINE_WIDTH_MIN}
              max={LINE_WIDTH_MAX}
              stepper
              onChange={(value) => patchStyle({ width: value })}
            />
          ) : null}
        </div>
      ) : null}
    </PanelSection>
  );
}

export function StarMapElementSections({
  target: { layer, update },
}: {
  target: StarMapTarget;
}): React.ReactElement | null {
  if (!layer) return null;
  return (
    <>
      {ELEMENT_SECTIONS.map((section, index) => (
        <div key={section.id} className='contents'>
          {index > 0 ? <StarMapDivider /> : null}
          <StarMapElementSection section={section} layer={layer} update={update} />
        </div>
      ))}
    </>
  );
}
