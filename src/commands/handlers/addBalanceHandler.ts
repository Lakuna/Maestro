import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import { sql } from "drizzle-orm";

import type { applicationCommandInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import db from "../../db/db.js";
import { usersTable } from "../../db/schema.js";
import ApplicationCommandOptionType from "../../discord/interactions/applicationCommands/ApplicationCommandOptionType.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import EmbedType from "../../discord/resources/message/EmbedType.js";
import MessageFlag from "../../discord/resources/message/MessageFlag.js";
import Permissions from "../../discord/topics/permissions/Permissions.js";
import responseForError from "../../utility/responseForError.js";
import waitUntil from "../../utility/waitUntil.js";

const addBalanceHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): Promise<void> => {
	try {
		const userOption = data.data.options?.find(
			({ name, type }) =>
				name === "user" && type === ApplicationCommandOptionType.USER
		);
		if (typeof userOption?.value !== "string") {
			throw new Error("Missing user option.");
		}

		const coinsOption = data.data.options?.find(
			({ name, type }) =>
				name === "coins" && type === ApplicationCommandOptionType.INTEGER
		);
		if (typeof coinsOption?.value !== "number") {
			throw new Error("Missing coins option.");
		}

		await db
			.insert(usersTable)
			.values({ coins: Math.round(coinsOption.value), id: userOption.value })
			.onConflictDoUpdate({
				set: {
					coins: sql`${usersTable.coins} + ${Math.round(coinsOption.value)}`
				},
				target: usersTable.id
			});

		await editOriginalInteractionResponse(data.application_id, data.token, {
			embeds: [
				{
					description: `<@${userOption.value}> now has ${Math.abs(coinsOption.value).toString()} ${coinsOption.value >= 0 ? "more" : "less"} ${Math.abs(coinsOption.value) === 1 ? "coin" : "coins"}.`,
					title: `${coinsOption.value >= 0 ? "Add" : "Subtract"} Balance`,
					type: EmbedType.RICH
				}
			]
		});
	} catch (e) {
		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			responseForError(e).data
		);
	}
};

/**
 * Handle the `addbal` command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function addBalanceHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): infer_<typeof interactionResponse> {
	if (
		!(BigInt(data.member?.permissions ?? 0) & BigInt(Permissions.ADMINISTRATOR))
	) {
		throw new Error("Only administrators can use this command.");
	}

	waitUntil(context, addBalanceHandlerDeferred(data));

	return {
		data: { flags: MessageFlag.EPHEMERAL },
		type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE
	};
}
