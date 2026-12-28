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
 * Handle the `Check Pauper Duel Commander Deck` message command.
 * @param data - The application command data.
 * @param commander - The name of the commander of the deck.
 * @param partner - The name of the partner commander of the deck.
 * @param decklist - The decklist to prefill the modal with.
 * @returns The Discord interaction response.
 * @internal
 */
export default function checkPauperDuelCommanderDeckHandler(
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>,
	commander?: string,
	partner?: string,
	decklist?: string
): infer_<typeof interactionResponse> {
	return {
		/* eslint-disable @typescript-eslint/naming-convention */
		data: {
			components: [
				{
					component: {
						custom_id:
							ModalComponent.CHECK_PAUPER_DUEL_COMMANDER_DECK_COMMANDER,
						style: TextInputStyle.SHORT,
						type: ComponentType.TEXT_INPUT,
						value: commander
					},
					description: "The name of the commander of the deck.",
					label: "Commander",
					type: ComponentType.LABEL
				},
				{
					component: {
						custom_id: ModalComponent.CHECK_PAUPER_DUEL_COMMANDER_DECK_PARTNER,
						style: TextInputStyle.SHORT,
						type: ComponentType.TEXT_INPUT,
						value: partner
					},
					description: "The name of the partner commander of the deck.",
					label: "Partner",
					type: ComponentType.LABEL
				},
				{
					component: {
						custom_id: ModalComponent.CHECK_PAUPER_DUEL_COMMANDER_DECK_DECKLIST,
						style: TextInputStyle.PARAGRAPH,
						type: ComponentType.TEXT_INPUT,
						value: decklist ?? getMessageContent(data.data)
					},
					description:
						"The decklist in Moxfield, Arena, MTGO, or plain text format. The commander and partner commander may or may not be included.",
					label: "Decklist",
					type: ComponentType.LABEL
				}
			],
			custom_id: Modal.CHECK_PAUPER_DUEL_COMMANDER_DECK,
			title: "Check Pauper Duel Commander Deck"
		},
		type: InteractionCallbackType.MODAL
		/* eslint-enable @typescript-eslint/naming-convention */
	};
}
