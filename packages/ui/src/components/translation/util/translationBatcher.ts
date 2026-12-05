import {
  FindTranslationsRequestDto,
  TranslationResponseDto,
  TranslationsService,
} from "@repo/wrapper/server";

export type ContentTranslationSourceType =
  FindTranslationsRequestDto.sourceType;
export type ContentTranslationLocale = FindTranslationsRequestDto.targetLocale;

/** Server limit for `sourceIds` in one request. */
const MAX_IDS_PER_REQUEST = 50;

interface Waiter {
  resolve: (translation: TranslationResponseDto | null) => void;
  reject: (error: unknown) => void;
}

type PendingBatch = Map<string, Waiter[]>;

const pendingBatches = new Map<string, PendingBatch>();

async function flushBatch(
  batchKey: string,
  sourceType: ContentTranslationSourceType,
  targetLocale: ContentTranslationLocale,
) {
  const batch = pendingBatches.get(batchKey);
  pendingBatches.delete(batchKey);
  if (!batch) return;

  const ids = [...batch.keys()];
  for (let start = 0; start < ids.length; start += MAX_IDS_PER_REQUEST) {
    const chunk = ids.slice(start, start + MAX_IDS_PER_REQUEST);
    try {
      const translations =
        await TranslationsService.translationControllerFindTranslationsV1({
          sourceType,
          sourceIds: chunk,
          targetLocale,
        });
      const bySourceId = new Map(
        translations.map((translation) => [translation.sourceId, translation]),
      );
      for (const id of chunk) {
        const translation = bySourceId.get(id) ?? null;
        batch.get(id)?.forEach((waiter) => waiter.resolve(translation));
      }
    } catch (error) {
      for (const id of chunk) {
        batch.get(id)?.forEach((waiter) => waiter.reject(error));
      }
    }
  }
}

/**
 * Stored translation of one piece of content, or `null` when the server has none
 * (the text is already in `targetLocale`, or its translation isn't ready yet).
 *
 * Every id requested in the same tick for the same type and locale is sent in one
 * request (split in chunks of 50), so a list of items costs a single round trip.
 */
export function fetchContentTranslation(
  sourceType: ContentTranslationSourceType,
  sourceId: string,
  targetLocale: ContentTranslationLocale,
): Promise<TranslationResponseDto | null> {
  const batchKey = `${sourceType}:${targetLocale}`;
  let batch = pendingBatches.get(batchKey);
  if (!batch) {
    batch = new Map();
    pendingBatches.set(batchKey, batch);
    setTimeout(() => {
      void flushBatch(batchKey, sourceType, targetLocale);
    }, 0);
  }

  return new Promise((resolve, reject) => {
    const waiters = batch.get(sourceId) ?? [];
    waiters.push({ resolve, reject });
    batch.set(sourceId, waiters);
  });
}
