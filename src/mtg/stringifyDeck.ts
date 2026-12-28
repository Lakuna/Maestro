import type { infer as infer_ } from "zod";

import type { DeepReadonly } from "../utility/DeepReadonly.js";
import type simpleDeck from "./simpleDeck.js";

import stringifyCards from "./stringifyCards.js";

/**
 * Convert a simple deck to a decklist (Moxfield format).
 * @param deck - The deck.
 * @param simple - Whether to exclude information that isn't the card name.
 * @returns A line in a decklist.
 * @internal
 */
export default function stringifyDeck(
	deck: DeepReadonly<infer_<typeof simpleDeck>>,
	simple = false
): string {
	const { mainboard, sideboard } = deck.boards;
	return `${mainboard?.map((cards) => stringifyCards(cards, simple)).join("\n") ?? ""}${sideboard?.length ? `\n\nSIDEBOARD:\n${sideboard.map((cards) => stringifyCards(cards, simple)).join("\n")}` : ""}`.trim();
}
