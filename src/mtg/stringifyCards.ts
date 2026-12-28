import type { infer as infer_ } from "zod";

import type { DeepReadonly } from "../utility/DeepReadonly.js";
import type simpleCards from "./simpleCards.js";

import stringifyCard from "./stringifyCard.js";

/**
 * Convert a simple set of cards to a line in a decklist.
 * @param cards - The set of cards.
 * @param simple - Whether to exclude information that isn't the card name.
 * @returns A line in a decklist.
 * @internal
 */
export default function stringifyCards(
	cards: DeepReadonly<infer_<typeof simpleCards>>,
	simple = false
): string {
	return `${cards.count.toString()} ${stringifyCard(cards.card, simple)}`;
}
