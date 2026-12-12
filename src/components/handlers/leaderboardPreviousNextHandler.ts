import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { messageComponentInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import createFollowupMessage from "../../discord/interactions/receivingAndResponding/createFollowupMessage.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import editWebhookMessage from "../../discord/resources/webhook/editWebhookMessage.js";
import responseForError from "../../utility/responseForError.js";
import responseForLeaderboard from "../../utility/responseForLeaderboard.js";
import waitUntil from "../../utility/waitUntil.js";

const leaderboardPreviousNextHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof messageComponentInteraction>>,
	offset: number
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

		const matches = /(?<page>-?\d+)/u.exec(embed.title);
		const page = parseInt(matches?.groups?.["page"] ?? "", 10) - 1;
		if (isNaN(page)) {
			throw new Error("Invalid page in embed title.");
		}

		await editWebhookMessage(
			data.application_id,
			data.token,
			data.message.id,
			(await responseForLeaderboard(page + offset)).data
		);
	} catch (e) {
		if (data.message?.id) {
			await editWebhookMessage(
				data.application_id,
				data.token,
				data.message.id,
				responseForError(e).data
			);
		} else {
			await createFollowupMessage(
				data.application_id,
				data.token,
				responseForError(e).data
			);
		}
	}
};

/**
 * Handle the Leaderboard `previous` and `next` button message components.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @param offset - The offset to apply to the leaderboard's current page number.
 * @returns The Discord interaction response.
 * @internal
 */
export default function leaderboardPreviousNextHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof messageComponentInteraction>>,
	offset: number
): infer_<typeof interactionResponse> {
	waitUntil(context, leaderboardPreviousNextHandlerDeferred(data, offset));

	return { type: InteractionCallbackType.DEFERRED_UPDATE_MESSAGE };
}
