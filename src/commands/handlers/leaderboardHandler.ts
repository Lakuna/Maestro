import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { applicationCommandInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import responseForError from "../../utility/responseForError.js";
import responseForLeaderboard from "../../utility/responseForLeaderboard.js";
import waitUntil from "../../utility/waitUntil.js";

const leaderboardHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>,
	page: number
): Promise<void> => {
	try {
		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			(await responseForLeaderboard(page)).data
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
 * Handle the `leaderboard` command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @param page - The page to display.
 * @returns The Discord interaction response.
 * @internal
 */
export default function leaderboardHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>,
	page = 0
): infer_<typeof interactionResponse> {
	waitUntil(context, leaderboardHandlerDeferred(data, page));

	return { type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE };
}
