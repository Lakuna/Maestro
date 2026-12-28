import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { messageComponentInteraction } from "../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../utility/DeepReadonly.js";

import Component from "./definitions/Component.js";
import gambaCallHandler from "./handlers/gambaCallHandler.js";
import gambaCancelHandler from "./handlers/gambaCancelHandler.js";
import gambaOpenCloseHandler from "./handlers/gambaOpenCloseHandler.js";
import gambaPlaceBetHandler from "./handlers/gambaPlaceBetHandler.js";
import leaderboardPreviousNextHandler from "./handlers/leaderboardPreviousNextHandler.js";

const isComponent = (id: string): id is Component =>
	Object.values<string>(Component).includes(id);

const assertNever = (value: never): never => {
	throw new Error(
		`Unexpected value \`${JSON.stringify(value)}\` of message component custom ID.`
	);
};

/**
 * Handle a Discord message component interaction.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The interaction response to return, or `undefined` to continue to normal handling behavior.
 * @internal
 */
export default function handleMessageComponent(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof messageComponentInteraction>>
): infer_<typeof interactionResponse> {
	if (!isComponent(data.data.custom_id)) {
		throw new Error(`Invalid component ID \`${data.data.custom_id}\`.`);
	}

	switch (data.data.custom_id) {
		case Component.GAMBA_CALL:
			return gambaCallHandler(data);
		case Component.GAMBA_CANCEL:
			return gambaCancelHandler(context, data);
		case Component.GAMBA_CLOSE:
			return gambaOpenCloseHandler(context, data, true);
		case Component.GAMBA_OPEN:
			return gambaOpenCloseHandler(context, data, false);
		case Component.GAMBA_PLACE_BET:
			return gambaPlaceBetHandler(data);
		case Component.LEADERBOARD_NEXT:
			return leaderboardPreviousNextHandler(context, data, 1);
		case Component.LEADERBOARD_PREVIOUS:
			return leaderboardPreviousNextHandler(context, data, -1);
		case Component.LEADERBOARD_REFRESH:
			return leaderboardPreviousNextHandler(context, data, 0);
		default:
			return assertNever(data.data.custom_id);
	}
}
