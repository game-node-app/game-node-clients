import type { TFunction } from "i18next";

/**
 * Achievement definitions (name, description) are stored in English on the
 * server: there is no translation column and the API returns one copy for every
 * locale. The GameNode achievements whose copy is already translated live here,
 * keyed by definition id; anything else keeps the server text.
 */
const TRANSLATED_DEFINITIONS: Record<
  string,
  { nameKey: string; descriptionKey: string }
> = {
  "first-shelf": {
    nameKey: "achievements.definitions.firstShelf.name",
    descriptionKey: "achievements.definitions.firstShelf.description",
  },
};

export interface AchievementText {
  name: string | null;
  description: string | null;
}

/**
 * Name and description of an achievement to display: the translated copy when
 * the definition has one, otherwise what the API returned (null for a hidden
 * achievement the viewer has not obtained).
 */
export function getAchievementText(
  achievement: { id: string; name: string | null; description: string | null },
  t: TFunction,
): AchievementText {
  const keys = TRANSLATED_DEFINITIONS[achievement.id];
  if (!keys) {
    return { name: achievement.name, description: achievement.description };
  }

  return {
    name: t(keys.nameKey as never),
    description: t(keys.descriptionKey as never),
  };
}
