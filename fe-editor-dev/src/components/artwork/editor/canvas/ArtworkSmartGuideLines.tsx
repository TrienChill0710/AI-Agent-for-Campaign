'use client';

import { memo } from 'react';
import { Group, Line, Text } from 'react-konva';
import type { GuideLine, SpacingGuide } from '@makeit-pod/core/shared/geometry/snap';
import { resolveContrastStrokeColor } from '@/stores/artworkEditorStore';
import type { ArtworkLayoutBackgroundConfig } from '@makeit-pod/core/artwork/model/layout';
import { scaleHandleCanvas } from '@/components/artwork/editor/chrome/canvasUtils';

const GUIDE_STROKE_WIDTH = 1;
const SPACING_LABEL_FONT_SIZE = 10;
const SPACING_LABEL_PADDING = 2;
const TICK_SIZE = 4;

interface ArtworkSmartGuideLinesProps {
  guides: GuideLine[];
  spacingGuides: SpacingGuide[];
  /** Canvas zoom — guide chrome is zoom-compensated so it keeps a constant on-screen size (mirrors the selection frame pattern). */
  zoom: number;
  /** Background of the layout the dragged element belongs to — used for contrast color. */
  background?: ArtworkLayoutBackgroundConfig;
}

function GuideStroke_({
  points,
  guideColor,
  strokeWidth,
}: {
  points: number[];
  guideColor: string;
  strokeWidth: number;
}) {
  return <Line points={points} stroke={guideColor} strokeWidth={strokeWidth} listening={false} />;
}

function SpacingLabel_({
  x,
  y,
  value,
  fontSize,
  padding,
}: {
  x: number;
  y: number;
  value: number;
  fontSize: number;
  padding: number;
}) {
  return (
    <Text
      x={x}
      y={y}
      text={`${value}px`}
      fontSize={fontSize}
      fill='#FFFFFF'
      padding={padding}
      listening={false}
    />
  );
}

export const ArtworkSmartGuideLines = memo(function ArtworkSmartGuideLines({
  guides,
  spacingGuides,
  zoom,
  background,
}: ArtworkSmartGuideLinesProps) {
  if (guides.length === 0 && spacingGuides.length === 0) return null;

  const strokeWidth = scaleHandleCanvas(GUIDE_STROKE_WIDTH, zoom);
  const tickSize = scaleHandleCanvas(TICK_SIZE, zoom);
  const fontSize = scaleHandleCanvas(SPACING_LABEL_FONT_SIZE, zoom);
  const padding = scaleHandleCanvas(SPACING_LABEL_PADDING, zoom);

  const guideColor = resolveContrastStrokeColor(background) === '#FFFFFF' ? '#FFFFFF' : '#EB2F96';

  return (
    <Group listening={false}>
      {guides.map((g, i) =>
        g.orientation === 'v' ? (
          <GuideStroke_
            key={`guide-v-${i}`}
            points={[g.position, g.start, g.position, g.end]}
            guideColor={guideColor}
            strokeWidth={strokeWidth}
          />
        ) : (
          <GuideStroke_
            key={`guide-h-${i}`}
            points={[g.start, g.position, g.end, g.position]}
            guideColor={guideColor}
            strokeWidth={strokeWidth}
          />
        ),
      )}

      {spacingGuides.map((sg, i) => {
        if (sg.orientation === 'h') {
          const midY = sg.cross;
          const midX = (sg.start + sg.end) / 2;
          return (
            <Group key={`spacing-h-${i}`} listening={false}>
              <GuideStroke_
                points={[sg.start, midY, sg.end, midY]}
                guideColor={guideColor}
                strokeWidth={strokeWidth}
              />
              <GuideStroke_
                points={[sg.start, midY - tickSize, sg.start, midY + tickSize]}
                guideColor={guideColor}
                strokeWidth={strokeWidth}
              />
              <GuideStroke_
                points={[sg.end, midY - tickSize, sg.end, midY + tickSize]}
                guideColor={guideColor}
                strokeWidth={strokeWidth}
              />
              <SpacingLabel_
                x={midX - scaleHandleCanvas(12, zoom)}
                y={midY - fontSize - padding}
                value={sg.value}
                fontSize={fontSize}
                padding={padding}
              />
            </Group>
          );
        }
        const midX = sg.cross;
        const midY = (sg.start + sg.end) / 2;
        return (
          <Group key={`spacing-v-${i}`} listening={false}>
            <GuideStroke_
              points={[midX, sg.start, midX, sg.end]}
              guideColor={guideColor}
              strokeWidth={strokeWidth}
            />
            <GuideStroke_
              points={[midX - tickSize, sg.start, midX + tickSize, sg.start]}
              guideColor={guideColor}
              strokeWidth={strokeWidth}
            />
            <GuideStroke_
              points={[midX - tickSize, sg.end, midX + tickSize, sg.end]}
              guideColor={guideColor}
              strokeWidth={strokeWidth}
            />
            <SpacingLabel_
              x={midX + padding + scaleHandleCanvas(2, zoom)}
              y={midY - fontSize / 2}
              value={sg.value}
              fontSize={fontSize}
              padding={padding}
            />
          </Group>
        );
      })}
    </Group>
  );
});
