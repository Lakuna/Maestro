import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import { eq, sql } from "drizzle-orm";

import type { applicationCommandInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import db from "../../db/db.js";
import { usersTable } from "../../db/schema.js";
import ApplicationCommandOptionType from "../../discord/interactions/applicationCommands/ApplicationCommandOptionType.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import EmbedType from "../../discord/resources/message/EmbedType.js";
import responseForError from "../../utility/responseForError.js";
import waitUntil from "../../utility/waitUntil.js";

const payHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): Promise<void> => {
	try {
		const commandUser = data.member?.user ?? data.user;
		if (!commandUser?.id) {
			throw new Error("Missing user ID.");
		}

		const userOption = data.data.options?.find(
			({ name, type }) =>
				name === "user" && type === ApplicationCommandOptionType.USER
		);
		if (typeof userOption?.value !== "string") {
			throw new Error("Missing user option.");
		}

		if (userOption.value === commandUser.id) {
			throw new Error("Cannot pay yourself.");
		}

		const coinsOption = data.data.options?.find(
			({ name, type }) =>
				name === "coins" && type === ApplicationCommandOptionType.INTEGER
		);
		if (typeof coinsOption?.value !== "number") {
			throw new Error("Missing coins option.");
		}

		if (coinsOption.value < 0) {
			throw new Error("Cannot pay negative coins.");
		}

		const [user] = await db
			.select()
			.from(usersTable)
			.where(eq(usersTable.id, commandUser.id))
			.limit(1);
		if ((user?.coins ?? 0) < coinsOption.value) {
			throw new Error(
				`Not enough coins (attempted to pay ${coinsOption.value.toString()}, had ${(user?.coins ?? 0).toString()}).`
			);
		}

		await db
			.update(usersTable)
			.set({
				coins: sql`${usersTable.coins} - ${Math.round(coinsOption.value)}`
			})
			.where(eq(usersTable.id, commandUser.id));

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
					description: `<@${commandUser.id}> gave ${Math.abs(coinsOption.value).toString()} ${Math.abs(coinsOption.value) === 1 ? "coin" : "coins"} to <@${userOption.value}>.`,
					title: "Pay User",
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
 * Handle the `pay` command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function payHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): infer_<typeof interactionResponse> {
	waitUntil(context, payHandlerDeferred(data));

	return { type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE };
}
