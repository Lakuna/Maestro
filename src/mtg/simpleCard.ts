import { boolean, object, optional, string } from "zod";

import card from "../scryfall/card.js";

/**
 * A simplified representation of a Magic card.
 * @internal
 */
const simpleCard = object({
	collectorNumber: optional(string()),
	foil: optional(boolean()),
	legalities: optional(card.shape.legalities),
	name: optional(string()),
	set: optional(string()),
	text: optional(string()),
	typeLine: optional(string())
});

export default simpleCard;
