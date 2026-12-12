import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { modalSubmitInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import sealedHandler from "../../commands/handlers/deckcheck/sealedHandler.js";
import ComponentType from "../../discord/components/ComponentType.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import MessageFlag from "../../discord/resources/message/MessageFlag.js";
import informDeck from "../../mtg/informDeck.js";
import parseDeckList from "../../mtg/parseDeckList.js";
import findComponent from "../../utility/findComponent.js";
import responseForError from "../../utility/responseForError.js";
import stringToSeeds from "../../utility/stringToSeeds.js";
import waitUntil from "../../utility/waitUntil.js";
import ModalComponent from "../definitions/ModalComponent.js";

const checkSealedDeckModalHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): Promise<void> => {
	try {
		const setComponent = findComponent(
			data.data.components,
			ModalComponent.CHECK_SEALED_DECK_SET
		);
		if (setComponent?.type !== ComponentType.TEXT_INPUT) {
			throw new Error(
				`Unexpected type \`${setComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.CHECK_SEALED_DECK_SET}\` component.`
			);
		}

		const seedsComponent = findComponent(
			data.data.components,
			ModalComponent.CHECK_SEALED_DECK_SEEDS
		);
		if (seedsComponent?.type !== ComponentType.TEXT_INPUT) {
			throw new Error(
				`Unexpected type \`${seedsComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.CHECK_SEALED_DECK_SEEDS}\` component.`
			);
		}

		const decklistComponent = findComponent(
			data.data.components,
			ModalComponent.CHECK_SEALED_DECK_DECKLIST
		);
		if (decklistComponent?.type !== ComponentType.TEXT_INPUT) {
			throw new Error(
				`Unexpected type \`${decklistComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.CHECK_SEALED_DECK_DECKLIST}\` component.`
			);
		}

		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			sealedHandler(
				await informDeck(parseDeckList(decklistComponent.value)),
				setComponent.value,
				stringToSeeds(seedsComponent.value)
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

export default function checkSealedDeckModalHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): infer_<typeof interactionResponse> {
	waitUntil(context, checkSealedDeckModalHandlerDeferred(data));

	return {
		data: { flags: MessageFlag.EPHEMERAL },
		type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE
	};
}
