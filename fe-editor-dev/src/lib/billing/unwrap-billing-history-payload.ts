import type { BillingHistoryItemResponseDto, OffsetPaginationDto } from '@/lib/api/types.gen';

/**
 * The `data` field of a billing-history response, as it can actually arrive.
 *
 * The OpenAPI schema declares exactly one shape (an array of
 * `{ data, message, timestamp }` envelopes), but the NestJS decorator that
 * generates it double-wraps the list: the runtime payload is a single envelope
 * object, not an array of them. Assuming the declared shape crashed the
 * `/pricing` page with `page.flatMap is not a function`.
 *
 * `src/lib/artwork/artworkListApi.ts` unwraps the same family of responses and
 * already handles two of these, so all three are treated as legitimate here
 * rather than trusting the schema.
 */
type BillingHistoryEnvelope = {
  data?: BillingHistoryItemResponseDto[];
  pagination?: OffsetPaginationDto;
};

export type BillingHistoryData =
  | BillingHistoryItemResponseDto[]
  | BillingHistoryEnvelope[]
  | BillingHistoryEnvelope
  | undefined;

export interface BillingHistoryPayload {
  readonly items: BillingHistoryItemResponseDto[];
  /** Only present when the envelope, rather than the response root, carries it. */
  readonly pagination?: OffsetPaginationDto;
}

/** An item is distinguished from an envelope by its own `id` — envelopes have none. */
function isHistoryItem(value: unknown): value is BillingHistoryItemResponseDto {
  return typeof value === 'object' && value !== null && 'id' in value;
}

function isEnvelope(value: unknown): value is BillingHistoryEnvelope {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Normalises whichever of the three shapes arrived into a flat item list plus
 * any pagination found alongside the items.
 */
export function unwrapBillingHistoryPayload(data: BillingHistoryData): BillingHistoryPayload {
  if (!data) return { items: [] };

  if (Array.isArray(data)) {
    const items = data.flatMap((entry) => {
      if (isHistoryItem(entry)) return [entry];
      if (isEnvelope(entry) && Array.isArray(entry.data)) return entry.data;
      return [];
    });

    return { items };
  }

  if (isEnvelope(data)) {
    return {
      items: Array.isArray(data.data) ? data.data : [],
      pagination: data.pagination,
    };
  }

  return { items: [] };
}
