import { describe, expect, it } from 'vitest';
import { MockupCategory } from '@/enums/mockup.enum';
import { MOCK_IMAGES } from '@/mocks/mockup';
import {
  getAllTemplates,
  getTemplatesByCategory,
  getTemplatesByIds,
  isMockupEditorPath,
  searchTemplates,
} from '@/utils/mockup.util';

// US-004 — Template library filtering & search

describe('getTemplatesByCategory (US-004)', () => {
  it('returns only templates matching the given category', () => {
    const result = getTemplatesByCategory(MockupCategory.MENS_CLOTHING);
    expect(result.every((t) => t.category === MockupCategory.MENS_CLOTHING)).toBe(true);
    expect(result.length).toBe(5); // men-1..men-5
  });

  it('returns templates for each populated category', () => {
    expect(getTemplatesByCategory(MockupCategory.WOMENS_CLOTHING)).toHaveLength(5);
    expect(getTemplatesByCategory(MockupCategory.KIDS_CLOTHING)).toHaveLength(3);
    expect(getTemplatesByCategory(MockupCategory.ACCESSORIES)).toHaveLength(3);
    expect(getTemplatesByCategory(MockupCategory.HOME_LIVING)).toHaveLength(3);
    expect(getTemplatesByCategory(MockupCategory.ALL_OVER_PRINT)).toHaveLength(3);
  });

  it('returns an empty array for a category with no templates', () => {
    expect(getTemplatesByCategory(MockupCategory.YOUR_PRODUCT_PHOTO)).toEqual([]);
  });
});

describe('getTemplatesByIds', () => {
  it('returns templates whose ids are in the provided list', () => {
    const result = getTemplatesByIds(['men-1', 'women-2', 'acc-3']);
    expect(result).toHaveLength(3);
    expect(result.map((t) => t.id).sort()).toEqual(['acc-3', 'men-1', 'women-2']);
  });

  it('returns an empty array when ids list is empty', () => {
    expect(getTemplatesByIds([])).toEqual([]);
  });

  it('ignores ids that do not exist', () => {
    const result = getTemplatesByIds(['men-1', 'nonexistent']);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('men-1');
  });
});

describe('getAllTemplates', () => {
  it('returns the full MOCK_IMAGES array', () => {
    expect(getAllTemplates()).toBe(MOCK_IMAGES);
    expect(getAllTemplates()).toHaveLength(MOCK_IMAGES.length);
  });
});

describe('searchTemplates (US-004)', () => {
  it('returns templates whose name contains the query (case-insensitive)', () => {
    const result = searchTemplates('casual');
    expect(result.length).toBeGreaterThanOrEqual(1);
    expect(result.every((t) => t.name.toLowerCase().includes('casual'))).toBe(true);
  });

  it('returns an empty array for an empty/whitespace query', () => {
    expect(searchTemplates('')).toEqual([]);
    expect(searchTemplates('   ')).toEqual([]);
    expect(searchTemplates('\t')).toEqual([]);
  });

  it('trims the query before matching', () => {
    const trimmed = searchTemplates('  street  ');
    const direct = searchTemplates('street');
    expect(trimmed.map((t) => t.id)).toEqual(direct.map((t) => t.id));
  });

  it('returns an empty array when no name matches', () => {
    expect(searchTemplates('zzznotfoundzzz')).toEqual([]);
  });
});

describe('isMockupEditorPath', () => {
  it('returns true for the bare editor route', () => {
    expect(isMockupEditorPath('/mockup/editor')).toBe(true);
  });

  it('returns true for the detail route', () => {
    expect(isMockupEditorPath('/mockup/editor/5')).toBe(true);
  });

  it('returns false for non-editor or sibling paths', () => {
    expect(isMockupEditorPath('/mockup')).toBe(false);
    expect(isMockupEditorPath('/mockup/editorial')).toBe(false);
    expect(isMockupEditorPath('/artwork/editor/5')).toBe(false);
  });

  it('returns false for undefined or empty input', () => {
    expect(isMockupEditorPath(undefined)).toBe(false);
    expect(isMockupEditorPath('')).toBe(false);
  });
});
