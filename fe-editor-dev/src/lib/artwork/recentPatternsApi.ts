import { RecentlyUsed } from '@/lib/api/sdk.gen';
import type { RecentlyUsedPatternResponseDto, RecordPatternUseDto } from '@/lib/api/types.gen';
import {
  imagePatternChoice,
  type PatternChoice,
  PRESET_PATTERN_STYLES,
  presetPatternChoice,
} from '@/lib/artwork/patternChoice';
import type { PatternTileStyle } from '@makeit-pod/core/artwork/engines/pattern/tiles';

/** The server keeps this many, so one page of the largest size reads them all. */
export const MAX_RECENT_PATTERNS = 30;
const LIST_LIMIT = 100;

// Presets this editor can't draw (a newer version's) and images without a source are skipped.
function toPatternChoice(item: RecentlyUsedPatternResponseDto): PatternChoice | null {
  if (item.style === 'custom') {
    return item.imageSrc
      ? imagePatternChoice(item.imageSrc, item.imageName ?? '', item.imageAssetId)
      : null;
  }
  const style = item.style as PatternTileStyle;
  return PRESET_PATTERN_STYLES.includes(style) ? presetPatternChoice(style) : null;
}

function toRecordBody(choice: PatternChoice): RecordPatternUseDto {
  if (choice.style !== 'custom') return { style: choice.style };
  if (choice.imageAssetId !== null) return { style: 'custom', imageAssetId: choice.imageAssetId };
  return { style: 'custom', imageSrc: choice.imageSrc, imageName: choice.imageName };
}

export async function fetchRecentPatterns(): Promise<PatternChoice[]> {
  const { data } = await RecentlyUsed.recentlyUsedControllerListPatterns({
    query: { page: 1, limit: LIST_LIMIT },
    throwOnError: true,
  });
  return data.data.data.flatMap((item) => toPatternChoice(item) ?? []);
}

export async function saveRecentPattern(choice: PatternChoice): Promise<void> {
  await RecentlyUsed.recentlyUsedControllerRecordPatternUse({
    body: toRecordBody(choice),
    throwOnError: true,
  });
}
