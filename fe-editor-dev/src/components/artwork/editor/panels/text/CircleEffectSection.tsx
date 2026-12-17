import { ArrowDownFromLine, ArrowUpFromLine } from 'lucide-react';
import ArrowDownCenter from '@/assets/icons/ArrowDownCenter';
import type React from 'react';
import type { Key } from 'react-aria-components';
import Select, { SelectItem } from '@/components/system/Select/Select';
import { IconButton } from '@/components/common/IconButton';
import Button from '@/components/system/Button/Button';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import type { CircleWarpVerticalAlign } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { createDefaultCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleDefaults';

export default function CircleEffectSection(): React.ReactElement {
  const { selectedTextLayer, updateTextWarp } = useArtworkTextPropertyActions();

  if (!selectedTextLayer || selectedTextLayer.warp.type !== 'circle') {
    return <PanelSection title='Effect' />;
  }

  const payload = selectedTextLayer.warp.payload;

  const handleInvertedChange = (key: Key | null) => {
    const isBottom = key === 'bottom';
    if (isBottom === payload.inverted) return;
    updateTextWarp({
      type: 'circle',
      payload: {
        ...payload,
        inverted: isBottom,
        rotationAngle: payload.rotationAngle + Math.PI,
      },
    });
  };

  const handleVerticalAlignChange = (value: CircleWarpVerticalAlign) => {
    updateTextWarp({
      type: 'circle',
      payload: { ...payload, verticalAlign: value },
    });
  };

  const handleReset = () => {
    updateTextWarp({
      type: 'circle',
      payload: {
        ...createDefaultCircleWarpPayload(payload.radius, payload.radiusY),
        arcAlign: 'end',
      },
    });
  };

  const verticalAlign = payload.verticalAlign ?? 'center';
  const isResetDisabled =
    payload.inverted === false &&
    payload.verticalAlign === 'center' &&
    payload.arcAlign === 'end' &&
    payload.rotationAngle === -Math.PI / 2 &&
    payload.arcLength === 0;

  return (
    <PanelSection title='Effect'>
      <div className='flex flex-col gap-3'>
        <div className='flex items-center gap-2 overflow-hidden'>
          <div className='min-w-0 flex-1'>
            <Select
              aria-label='Text position on circle'
              selectedKey={payload.inverted ? 'bottom' : 'top'}
              onSelectionChange={handleInvertedChange}
              className='min-w-0! w-full!'
              triggerClassName='h-10! w-full!'
            >
              <SelectItem key='top' id='top'>
                Top
              </SelectItem>
              <SelectItem key='bottom' id='bottom'>
                Bottom
              </SelectItem>
            </Select>
          </div>

          <div className='shrink-0 flex items-center gap-1'>
            <IconButton
              aria-label='Align text outside arc'
              isActive={verticalAlign === 'top'}
              onClick={() => handleVerticalAlignChange('top')}
              rounded='radius-10'
            >
              <ArrowUpFromLine className='h-4 w-4' />
            </IconButton>
            <IconButton
              aria-label='Align text center on arc'
              isActive={verticalAlign === 'center'}
              onClick={() => handleVerticalAlignChange('center')}
              rounded='radius-10'
            >
              <ArrowDownCenter className='h-4 w-4' />
            </IconButton>
            <IconButton
              aria-label='Align text inside arc'
              isActive={verticalAlign === 'bottom'}
              onClick={() => handleVerticalAlignChange('bottom')}
              rounded='radius-10'
            >
              <ArrowDownFromLine className='h-4 w-4' />
            </IconButton>
          </div>
        </div>
      </div>
      <Button
        variant='outline'
        color='neutral'
        size='medium'
        onPress={handleReset}
        isDisabled={isResetDisabled}
        className='w-full'
      >
        Reset
      </Button>
    </PanelSection>
  );
}
