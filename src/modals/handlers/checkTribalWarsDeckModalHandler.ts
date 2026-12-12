import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { modalSubmitInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import tribalHandler from "../../commands/handlers/deckcheck/tribalHandler.js";
import ComponentType from "../../discord/components/ComponentType.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import MessageFlag from "../../discord/resources/message/MessageFlag.js";
import informDeck from "../../mtg/informDeck.js";
import parseDeckList from "../../mtg/parseDeckList.js";
import findComponent from "../../utility/findComponent.js";
import responseForError from "../../utility/responseForError.js";
import waitUntil from "../../utility/waitUntil.js";
import ModalComponent from "../definitions/ModalComponent.js";

const checkTribalWarsDeckModalHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): Promise<void> => {
	try {
		const decklistComponent = findComponent(
			data.data.components,
			ModalComponent.CHECK_TRIBAL_WARS_DECK_DECKLIST
		);
		if (decklistComponent?.type !== ComponentType.TEXT_INPUT) {
			throw new Error(
				`Unexpected type \`${decklistComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.CHECK_TRIBAL_WARS_DECK_DECKLIST}\` component.`
			);
		}

		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			await tribalHandler(
				await informDeck(parseDeckList(decklistComponent.value))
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

export default function checkTribalWarsDeckModalHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): infer_<typeof interactionResponse> {
	waitUntil(context, checkTribalWarsDeckModalHandlerDeferred(data));

	return {
		data: { flags: MessageFlag.EPHEMERAL },
		type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE
	};
}
