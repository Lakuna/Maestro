import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { applicationCommandInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import db from "../../db/db.js";
import { gambasTable, optionsTable } from "../../db/schema.js";
import ApplicationCommandOptionType from "../../discord/interactions/applicationCommands/ApplicationCommandOptionType.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import Permissions from "../../discord/topics/permissions/Permissions.js";
import responseForError from "../../utility/responseForError.js";
import responseForGamba from "../../utility/responseForGamba.js";
import waitUntil from "../../utility/waitUntil.js";

const gambaHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): Promise<void> => {
	try {
		const optionsOption = data.data.options?.find(
			({ name, type }) =>
				name === "options" && type === ApplicationCommandOptionType.STRING
		);
		if (typeof optionsOption?.value !== "string") {
			throw new Error("Missing options option.");
		}

		const values = optionsOption.value
			.split(",")
			.map((option) => option.trim());
		if (values.length < 2) {
			throw new Error(
				"Cannot create a gambling instance with less than two options."
			);
		}

		const [gamba] = await db.insert(gambasTable).values({}).returning();
		if (!gamba) {
			throw new Error("Failed to create gambling instance.");
		}

		const options = values.map((value) => ({ gambaId: gamba.id, value }));
		await db.insert(optionsTable).values(options);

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

/**
 * Handle the `gamba` command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function gambaHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): infer_<typeof interactionResponse> {
	if (
		!(BigInt(data.member?.permissions ?? 0) & BigInt(Permissions.ADMINISTRATOR))
	) {
		throw new Error("Only administrators can use this command.");
	}

	waitUntil(context, gambaHandlerDeferred(data));

	return { type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE };
}
