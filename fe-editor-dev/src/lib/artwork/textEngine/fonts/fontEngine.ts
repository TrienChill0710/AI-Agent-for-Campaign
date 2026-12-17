import type { FontEngine } from '@makeit-pod/core/artwork/engines/font/fontEngine';
import { createBrowserFontEngine } from '@/lib/artwork/textEngine/fonts/browserFontEngine';

export const fontEngine: FontEngine = createBrowserFontEngine();
