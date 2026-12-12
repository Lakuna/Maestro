import type { infer as infer_ } from "zod";

import type { channelMessageWithSourceResponse } from "../discord/interactions/receivingAndResponding/interactionResponse.js";

import InteractionCallbackType from "../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import EmbedType from "../discord/resources/message/EmbedType.js";
import MessageFlag from "../discord/resources/message/MessageFlag.js";

/**
 * Create a response that represents an error.
 * @param e - The error.
 * @returns The response.
 * @internal
 */
export default function responseForError(
	e: unknown
): infer_<typeof channelMessageWithSourceResponse> & { data: object } {
	const rawDescription =
		typeof e === "string" ? e
		: e instanceof Error ? e.message
		: JSON.stringify(e);

	let description = rawDescription;
	try {
		JSON.parse(description);
		description = `\`\`\`json\n${description}\n\`\`\``;
	} catch {
		// `description` is not JSON, display it as-is.
	}

	if (description.length > 0x1000) {
		// There isn't an easy way to display longer messages than this within Discord, so fall back to the console.
		// eslint-disable-next-line no-console
		console.error(rawDescription);

		description = "Error description too long to display (check console).";
	}

	return {
		data: {
			embeds: [
				{ color: 0xff0000, description, title: "Error", type: EmbedType.RICH }
			],
			flags: MessageFlag.EPHEMERAL
		},
		type: InteractionCallbackType.CHANNEL_MESSAGE_WITH_SOURCE
	};
}
