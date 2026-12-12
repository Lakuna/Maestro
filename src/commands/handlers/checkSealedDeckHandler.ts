import type { infer as infer_ } from "zod";

import type { applicationCommandInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import ComponentType from "../../discord/components/ComponentType.js";
import TextInputStyle from "../../discord/components/TextInputStyle.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import Modal from "../../modals/definitions/Modal.js";
import ModalComponent from "../../modals/definitions/ModalComponent.js";
import getMessageContent from "../../utility/getMessageContent.js";

/**
 * Handle the `Check Sealed Deck` message command.
 * @param data - The application command data.
 * @param set - The set code to prefill the modal with.
 * @param seeds - The seeds to prefill the modal with.
 * @param decklist - The decklist to prefill the modal with.
 * @returns The Discord interaction response.
 * @internal
 */
export default function checkSealedDeckHandler(
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>,
	set?: string,
	seeds?: string,
	decklist?: string
): infer_<typeof interactionResponse> {
	return {
		/* eslint-disable @typescript-eslint/naming-convention */
		data: {
			components: [
				{
					component: {
						custom_id: ModalComponent.CHECK_SEALED_DECK_SET,
						max_length: 3,
						min_length: 3,
						style: TextInputStyle.SHORT,
						type: ComponentType.TEXT_INPUT,
						value: set
					},
					description: "The code of the set.",
					label: "Set",
					type: ComponentType.LABEL
				},
				{
					component: {
						custom_id: ModalComponent.CHECK_SEALED_DECK_SEEDS,
						style: TextInputStyle.SHORT,
						type: ComponentType.TEXT_INPUT,
						value: seeds
					},
					description:
						"The comma- and/or whitespace-separated seeds to use in the PRNG.",
					label: "Seeds",
					type: ComponentType.LABEL
				},
				{
					component: {
						custom_id: ModalComponent.CHECK_SEALED_DECK_DECKLIST,
						style: TextInputStyle.PARAGRAPH,
						type: ComponentType.TEXT_INPUT,
						value: decklist ?? getMessageContent(data.data)
					},
					description:
						"The deck list in Moxfield, Arena, MTGO, or plain text format.",
					label: "Deck List",
					type: ComponentType.LABEL
				}
			],
			custom_id: Modal.CHECK_SEALED_DECK,
			title: "Check Sealed Deck"
		},
		type: InteractionCallbackType.MODAL
		/* eslint-enable @typescript-eslint/naming-convention */
	};
}
