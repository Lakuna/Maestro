import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import { eq } from "drizzle-orm";

import type { modalSubmitInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import db from "../../db/db.js";
import { gambaTable, optionTable } from "../../db/schema.js";
import ComponentType from "../../discord/components/ComponentType.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import findComponent from "../../utility/findComponent.js";
import responseForError from "../../utility/responseForError.js";
import responseForGamba from "../../utility/responseForGamba.js";
import waitUntil from "../../utility/waitUntil.js";
import ModalComponent from "../definitions/ModalComponent.js";

const placeBetModalHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): Promise<void> => {
	try {
		if (!data.message?.id) {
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

		const valueComponent = findComponent(
			data.data.components,
			ModalComponent.PLACE_BET_VALUE
		);
		if (valueComponent?.type !== ComponentType.RADIO_GROUP) {
			throw new Error(
				`Unexpected type \`${valueComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.PLACE_BET_VALUE}\` component.`
			);
		}

		const coinsComponent = findComponent(
			data.data.components,
			ModalComponent.PLACE_BET_COINS
		);
		if (coinsComponent?.type !== ComponentType.TEXT_INPUT) {
			throw new Error(
				`Unexpected type \`${coinsComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.PLACE_BET_COINS}\` component.`
			);
		}

		const [gamba] = await db
			.select()
			.from(gambaTable)
			.where(eq(gambaTable.id, gambaId));
		if (!gamba) {
			throw new Error(`Failed to fetch gamba #${gambaId.toString()}`);
		}

		const options = await db
			.select()
			.from(optionTable)
			.where(eq(optionTable.gambaId, gambaId));

		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			responseForGamba(gamba, options, []).data
		);
	} catch (e) {
		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			responseForError(e).data
		);
	}
};

export default function placeBetModalHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): infer_<typeof interactionResponse> {
	// eslint-disable-next-line no-console
	console.info(JSON.stringify(data));

	waitUntil(context, placeBetModalHandlerDeferred(data));

	return { type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE };
}
