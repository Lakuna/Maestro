import type { infer as infer_ } from "zod";

import type validationRequest from "./validationRequest.js";

import validationResponse from "./validationResponse.js";

export default async function validateDeck(
	request: Readonly<infer_<typeof validationRequest>>
): Promise<infer_<typeof validationResponse>> {
	const response = await fetch(
		"https://pauperduelcommander.fr/api/validate-deck.php",
		{ body: new URLSearchParams(request), method: "POST" }
	);
	if (!response.ok) {
		throw new Error(await response.text());
	}

	const out = validationResponse.safeParse(await response.json());
	if (!out.success) {
		throw out.error;
	}

	return out.data;
}
