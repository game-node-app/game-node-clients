import { useEffect, useRef, useState } from "react";
import type { WordSearchDuelDto } from "@repo/wrapper/server";
import { playDuelSound } from "#@/components/daily/duel/duelSounds";
import type { DuelCard } from "#@/components/daily/duel/useWordSearchDuel";

/** A card to hold up in the middle of the screen. */
export interface DuelPlay {
  id: number;
  card: DuelCard;
  /** Played by the viewer, or thrown at them. */
  mine: boolean;
  /** The viewer's shield stopped it. */
  blocked?: boolean;
  /** A mirror sent it back: the viewer's, or the opponent's. */
  reflected?: boolean;
}

/** How long the played card stays up, as its animation does. */
const SPOTLIGHT_MS = 1600;
/** How long each attack lasts on the other side, warning included. */
const ATTACK_MS: Partial<Record<DuelCard, number>> = {
  fog: 6000,
  freeze: 4000,
  blank: 11000,
  shuffle: 2000,
  spin: 9000,
};

/**
 * Turns what changed between two reads of the duel into sounds and cards on
 * screen. What was already there on the first read stays quiet.
 */
export const useDuelFeedback = (duel: WordSearchDuelDto) => {
  const found = duel.words.filter((word) => word.done).length;
  const effect = duel.effect;
  const effectKey = effect ? `${effect.card}${effect.from}` : "";
  const [play, setPlay] = useState<DuelPlay>();
  const [attack, setAttack] = useState<{ card: DuelCard; id: number }>();
  const seen = useRef({
    found,
    cards: duel.hand.length,
    effect: effectKey,
    blockedAt: duel.blockedAt,
    reflectedAt: duel.reflectedAt,
  });

  useEffect(() => {
    const last = seen.current;
    seen.current = {
      found,
      cards: duel.hand.length,
      effect: effectKey,
      blockedAt: duel.blockedAt,
      reflectedAt: duel.reflectedAt,
    };
    if (found > last.found) playDuelSound("found");
    if (duel.hand.length > last.cards)
      setTimeout(() => playDuelSound("deal"), 250);
    if (effect && effectKey !== last.effect) {
      playDuelSound(effect.card);
      navigator.vibrate?.([80, 50, 120]);
      setPlay({
        id: Date.now(),
        card: effect.card,
        mine: false,
        reflected: effect.reflected,
      });
      // It never reached the opponent.
      if (effect.reflected) setAttack(undefined);
    }
    if (duel.blockedAt && duel.blockedAt !== last.blockedAt) {
      playDuelSound("blocked");
      setPlay({ id: Date.now(), card: "shield", mine: false, blocked: true });
    }
    if (duel.reflectedAt && duel.reflectedAt !== last.reflectedAt) {
      playDuelSound("mirror");
      setPlay({ id: Date.now(), card: "mirror", mine: false, reflected: true });
    }
  }, [
    found,
    duel.hand.length,
    duel.blockedAt,
    duel.reflectedAt,
    effect,
    effectKey,
  ]);

  useEffect(() => {
    if (!play) return;
    const timer = setTimeout(() => setPlay(undefined), SPOTLIGHT_MS);
    return () => clearTimeout(timer);
  }, [play]);

  useEffect(() => {
    if (!attack) return;
    const timer = setTimeout(
      () => setAttack(undefined),
      ATTACK_MS[attack.card],
    );
    return () => clearTimeout(timer);
  }, [attack]);

  return {
    play,
    /** The viewer's attack still acting on the opponent. */
    attack: attack?.card,
    /** Call once the server has accepted a card. */
    used: (card: DuelCard) => {
      playDuelSound(card);
      setPlay({ id: Date.now(), card, mine: true });
      if (ATTACK_MS[card]) setAttack({ card, id: Date.now() });
    },
  };
};
