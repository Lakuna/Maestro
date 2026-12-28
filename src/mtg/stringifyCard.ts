import type { infer as infer_ } from "zod";

import type { DeepReadonly } from "../utility/DeepReadonly.js";
import type simpleCard from "./simpleCard.js";

/**
 * Convert a simple card to a line in a decklist without a quantity.
 * @param card - The card.
 * @param simple - Whether to exclude information that isn't the card name.
 * @returns A line in a decklist without a quantity.
 * @internal
 */
export default function stringifyCard(
	card: DeepReadonly<infer_<typeof simpleCard>>,
	simple = false
): string {
	return `${card.name ?? "`undefined`"}${card.set && !simple ? ` (${card.set.toUpperCase()})${card.collectorNumber ? ` ${card.collectorNumber}${card.foil ? " *F*" : ""}` : ""}` : ""}`;
}
