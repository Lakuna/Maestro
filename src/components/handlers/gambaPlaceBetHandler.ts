import type { infer as infer_ } from "zod";

import type { messageComponentInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import ComponentType from "../../discord/components/ComponentType.js";
import TextInputStyle from "../../discord/components/TextInputStyle.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import Modal from "../../modals/definitions/Modal.js";
import ModalComponent from "../../modals/definitions/ModalComponent.js";

/**
 * Handle the gambling instance `placebet` button message component.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function gambaPlaceBetHandler(
	data: DeepReadonly<infer_<typeof messageComponentInteraction>>
): infer_<typeof interactionResponse> {
	if (!data.message) {
		throw new Error("No message.");
	}

	const [embed] = data.message.embeds;
	if (!embed) {
		throw new Error("No embed.");
	}

	if (!embed.title) {
		throw new Error("No embed title.");
	}

	const matches = /(?<gambaId>-?\d+)/u.exec(embed.title);
	const gambaId = parseInt(matches?.groups?.["gambaId"] ?? "", 10) - 1;
	if (isNaN(gambaId)) {
		throw new Error("Invalid gambling instance ID in embed title.");
	}

	if (!embed.fields) {
		throw new Error("No embed fields.");
	}

	const values = embed.fields.map((field) => field.name);

	return {
		/* eslint-disable @typescript-eslint/naming-convention */
		data: {
			components: [
				{
					component: {
						custom_id: ModalComponent.PLACE_BET_VALUE,
						options: values.map((value) => ({ label: value, value })),
						type: ComponentType.RADIO_GROUP
					},
					description: "The option that you predict will win the bet.",
					label: "Prediction",
					type: ComponentType.LABEL
				},
				{
					component: {
						custom_id: ModalComponent.PLACE_BET_COINS,
						style: TextInputStyle.SHORT,
						type: ComponentType.TEXT_INPUT
					},
					description:
						"The amount of coins you are betting. Must be at least 100.",
					label: "Wager",
					type: ComponentType.LABEL
				}
			],
			custom_id: Modal.PLACE_BET,
			title: "Place Bet"
		},
		type: InteractionCallbackType.MODAL
		/* eslint-enable @typescript-eslint/naming-convention */
	};
}
