import { array, enum as enum_, object, string } from "zod";

import ValidationRule from "./ValidationRule.js";

/**
 * An error when validating a Pauper Duel Commander deck.
 * @see {@link https://pauperduelcommander.fr/en/validator/}
 * @internal
 */
const validationError = object({
	cards: array(string()),
	message: string(),
	rule: enum_(ValidationRule)
});

export default validationError;
