import { enum as enum_, object, string } from "zod";

import Locale from "./Locale.js";

/**
 * A request to validate a Pauper Duel Commander deck.
 * @see {@link https://pauperduelcommander.fr/en/validator/}
 * @internal
 */
const validationRequest = object({
	commander: string(),
	decklist: string(),
	locale: enum_(Locale),
	partner: string()
});

export default validationRequest;
