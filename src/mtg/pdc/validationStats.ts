import { int, object } from "zod";

/**
 * Deck statistics in a response to a request to validate a Pauper Duel Commander deck.
 * @see {@link https://pauperduelcommander.fr/en/validator/}
 * @internal
 */
const validationStats = object({
	/* eslint-disable @typescript-eslint/naming-convention */
	total_cards: int(),
	unique_cards: int()
	/* eslint-enable @typescript-eslint/naming-convention */
});

export default validationStats;
