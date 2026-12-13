import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import { eq, sql } from "drizzle-orm";

import type { messageComponentInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import db from "../../db/db.js";
import {
	betsTable,
	gambasTable,
	optionsTable,
	usersTable
} from "../../db/schema.js";
import createFollowupMessage from "../../discord/interactions/receivingAndResponding/createFollowupMessage.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import EmbedType from "../../discord/resources/message/EmbedType.js";
import Permissions from "../../discord/topics/permissions/Permissions.js";
import responseForError from "../../utility/responseForError.js";
import responseForGamba from "../../utility/responseForGamba.js";
import waitUntil from "../../utility/waitUntil.js";

const gambaCancelHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof messageComponentInteraction>>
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

		const options = await db
			.select()
			.from(optionsTable)
			.where(eq(optionsTable.gambaId, gambaId));
		const [option] = options;
		if (!option) {
			throw new Error("No option found.");
		}

		// Set the "winner" of the gambling instance so that it can't be interacted with anymore.
		const [gamba] = await db
			.update(gambasTable)
			.set({ winningOptionValue: option.value })
			.where(eq(gambasTable.id, gambaId))
			.returning();
		if (!gamba) {
			throw new Error(`Failed to update gamba #${gambaId.toString()}.`);
		}

		const bets = await db
			.select()
			.from(betsTable)
			.where(eq(betsTable.gambaId, gambaId));
		for (const bet of bets) {
			// eslint-disable-next-line no-await-in-loop
			await db
				.update(usersTable)
				.set({ coins: sql`${usersTable.coins} + ${Math.round(bet.coins)}` })
				.where(eq(usersTable.id, bet.userId));
		}

		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			responseForGamba(gamba, options, bets).data
		);

		await createFollowupMessage(data.application_id, data.token, {
			embeds: [
				{
					description: bets
						.map(
							// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
							(bet) =>
								`- ${bet.coins.toString()} coins were returned to <@${bet.userId}>.`
						)
						.join("\n"),
					title: `Gambling Instance #${gambaId.toString()} Canceled`,
					type: EmbedType.RICH
				}
			]
		});
	} catch (e) {
		await createFollowupMessage(
			data.application_id,
			data.token,
			responseForError(e).data
		);
	}
};

/**
 * Handle the gambling instance `call` button message component.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function gambaCancelHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof messageComponentInteraction>>
): infer_<typeof interactionResponse> {
	if (
		!(BigInt(data.member?.permissions ?? 0) & BigInt(Permissions.ADMINISTRATOR))
	) {
		throw new Error("Only administrators can use this command.");
	}

	waitUntil(context, gambaCancelHandlerDeferred(data));

	return { type: InteractionCallbackType.DEFERRED_UPDATE_MESSAGE };
}
