import type { WcTemplateId } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';

/** The tile image of a template: the Figma tile, exported to `public/` (a UI asset). */
export const wordcloudTemplateThumb = (id: WcTemplateId): string =>
  `/images/artwork/wordcloud/templates/${id}.webp`;
