import { boolean, object } from "zod";

import validationData from "./validationData.js";

/**
 * A response to a request to validate a Pauper Duel Commander deck.
 * @see {@link https://pauperduelcommander.fr/en/validator/}
 * @internal
 */
const validationResponse = object({ data: validationData, success: boolean() });

export default validationResponse;
