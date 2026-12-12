import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import { eq } from "drizzle-orm";

import type { messageComponentInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import db from "../../db/db.js";
import { betsTable, gambasTable, optionsTable } from "../../db/schema.js";
import createFollowupMessage from "../../discord/interactions/receivingAndResponding/createFollowupMessage.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import Permissions from "../../discord/topics/permissions/Permissions.js";
import responseForError from "../../utility/responseForError.js";
import responseForGamba from "../../utility/responseForGamba.js";
import waitUntil from "../../utility/waitUntil.js";

const gambaOpenCloseHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof messageComponentInteraction>>,
	isClosed: boolean
): Promise<void> => {
	try {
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
		const gambaId = parseInt(matches?.groups?.["gambaId"] ?? "", 10);
		if (isNaN(gambaId)) {
			throw new Error("Invalid gambling instance ID in embed title.");
		}

		await db
			.update(gambasTable)
			.set({ isClosed })
			.where(eq(gambasTable.id, gambaId));

		const [gamba] = await db
			.select()
			.from(gambasTable)
			.where(eq(gambasTable.id, gambaId));
		if (!gamba) {
			throw new Error(`Failed to fetch gamba #${gambaId.toString()}.`);
		}

		const bets = await db
			.select()
			.from(betsTable)
			.where(eq(betsTable.gambaId, gambaId));

		const options = await db
			.select()
			.from(optionsTable)
			.where(eq(optionsTable.gambaId, gambaId));

		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			responseForGamba(gamba, options, bets).data
		);
	} catch (e) {
		await createFollowupMessage(
			data.application_id,
			data.token,
			responseForError(e).data
		);
	}
};

/**
 * Handle the Gamba `Close` button message component.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @param isClosed - Whether or not the gambling instance should be closed.
 * @returns The Discord interaction response.
 * @internal
 */
export default function gambaOpenCloseHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof messageComponentInteraction>>,
	isClosed: boolean
): infer_<typeof interactionResponse> {
	if (
		!(BigInt(data.member?.permissions ?? 0) & BigInt(Permissions.ADMINISTRATOR))
	) {
		throw new Error("Only administrators can use this command.");
	}

	waitUntil(context, gambaOpenCloseHandlerDeferred(data, isClosed));

	return { type: InteractionCallbackType.DEFERRED_UPDATE_MESSAGE };
}
