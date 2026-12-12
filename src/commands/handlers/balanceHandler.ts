import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import { eq } from "drizzle-orm";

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

const balanceHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): Promise<void> => {
	try {
		const commandUser = data.member?.user ?? data.user;

		const userOption = data.data.options?.find(
			({ name, type }) =>
				name === "user" && type === ApplicationCommandOptionType.USER
		);
		const userId =
			typeof userOption?.value === "string" ?
				userOption.value
			:	commandUser?.id;
		if (!userId) {
			throw new Error("Missing user ID.");
		}

		const [user] = await db
			.select()
			.from(usersTable)
			.where(eq(usersTable.id, userId))
			.limit(1);

		await editOriginalInteractionResponse(data.application_id, data.token, {
			embeds: [
				{
					description: `<@${user?.id ?? userId}> has ${(user?.coins ?? 0).toString()} coins.`,
					title: "Coin Balance",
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
 * Handle the `balance` command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function balanceHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): infer_<typeof interactionResponse> {
	waitUntil(context, balanceHandlerDeferred(data));

	return { type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE };
}
