import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { applicationCommandInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import MessageFlag from "../../discord/resources/message/MessageFlag.js";
import informDeck from "../../mtg/informDeck.js";
import parseDeckList from "../../mtg/parseDeckList.js";
import getMessageContent from "../../utility/getMessageContent.js";
import responseForError from "../../utility/responseForError.js";
import waitUntil from "../../utility/waitUntil.js";
import classicHandler from "./deckcheck/classicHandler.js";

const checkClassicMagicDeckHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): Promise<void> => {
	try {
		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			classicHandler(
				await informDeck(parseDeckList(getMessageContent(data.data)))
			)
		);
	} catch (e) {
		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			responseForError(e).data
		);
	}
};

/**
 * Handle the `Check Classic Magic Deck` message command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function checkClassicMagicDeckHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): infer_<typeof interactionResponse> {
	waitUntil(context, checkClassicMagicDeckHandlerDeferred(data));

	return {
		data: { flags: MessageFlag.EPHEMERAL },
		type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE
	};
}
