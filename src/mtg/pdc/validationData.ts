import { array, boolean, object } from "zod";

import validationError from "./validationError.js";
import validationStats from "./validationStats.js";

/**
 * Data in a response to a request to validate a Pauper Duel Commander deck.
 * @see {@link https://pauperduelcommander.fr/en/validator/}
 * @internal
 */
const validationData = object({
	/* eslint-disable @typescript-eslint/naming-convention */
	errors: array(validationError),
	is_valid: boolean(),
	stats: validationStats,
	warnings: array(validationError)
	/* eslint-enable @typescript-eslint/naming-convention */
});

export default validationData;
