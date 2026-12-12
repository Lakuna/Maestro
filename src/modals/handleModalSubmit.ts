import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { modalSubmitInteraction } from "../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../utility/DeepReadonly.js";

import Modal from "./definitions/Modal.js";
import callBetModalHandler from "./handlers/callBetModalHandler.js";
import checkClassicMagicDeckModalHandler from "./handlers/checkClassicMagicDeckModalHandler.js";
import checkSealedDeckModalHandler from "./handlers/checkSealedDeckModalHandler.js";
import checkTribalWarsDeckModalHandler from "./handlers/checkTribalWarsDeckModalHandler.js";
import placeBetModalHandler from "./handlers/placeBetModalHandler.js";

const isModal = (id: string): id is Modal =>
	Object.values<string>(Modal).includes(id);

/**
 * Handle a Discord modal submit interaction.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The interaction response to return, or `undefined` to continue to normal handling behavior.
 * @internal
 */
export default function handleModalSubmit(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): infer_<typeof interactionResponse> {
	if (!isModal(data.data.custom_id)) {
		throw new Error(`Invalid modal ID \`${data.data.custom_id}\`.`);
	}

	switch (data.data.custom_id) {
		case Modal.CALL_BET:
			return callBetModalHandler(context, data);
		case Modal.CHECK_CLASSIC_MAGIC_DECK:
			return checkClassicMagicDeckModalHandler(context, data);
		case Modal.CHECK_SEALED_DECK:
			return checkSealedDeckModalHandler(context, data);
		case Modal.CHECK_TRIBAL_WARS_DECK:
			return checkTribalWarsDeckModalHandler(context, data);
		case Modal.PLACE_BET:
			return placeBetModalHandler(context, data);
		default:
			return data.data.custom_id;
	}
}
