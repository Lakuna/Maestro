import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { applicationCommandInteraction } from "../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../utility/DeepReadonly.js";

import addBalanceDefinition from "./definitions/addBalanceDefinition.js";
import balanceDefinition from "./definitions/balanceDefinition.js";
import checkClassicMagicDeckDefinition from "./definitions/checkClassicMagicDeckDefinition.js";
import checkPauperDuelCommanderDeckDefinition from "./definitions/checkPauperDuelCommanderDeckDefinition.js";
import checkSealedDeckDefinition from "./definitions/checkSealedDeckDefinition.js";
import checkTribalWarsDeckDefinition from "./definitions/checkTribalWarsDeckDefinition.js";
import deckCheckDefinition from "./definitions/deckCheckDefinition.js";
import gambaDefinition from "./definitions/gambaDefinition.js";
import leaderboardDefinition from "./definitions/leaderboardDefinition.js";
import openPackDefinition from "./definitions/openPackDefinition.js";
import payDefinition from "./definitions/payDefinition.js";
import randomChampionsMeetingDefinition from "./definitions/randomChampionsMeetingDefinition.js";
import sealedPoolDefinition from "./definitions/sealedPoolDefinition.js";
import seedGenerateDefinition from "./definitions/seedGenerateDefinition.js";
import setBalanceDefinition from "./definitions/setBalanceDefinition.js";
import timerDefinition from "./definitions/timerDefinition.js";
import addBalanceHandler from "./handlers/addBalanceHandler.js";
import balanceHandler from "./handlers/balanceHandler.js";
import checkClassicMagicDeckHandler from "./handlers/checkClassicMagicDeckHandler.js";
import checkPauperDuelCommanderDeckHandler from "./handlers/checkPauperDuelCommanderDeckHandler.js";
import checkSealedDeckHandler from "./handlers/checkSealedDeckHandler.js";
import checkTribalWarsDeckHandler from "./handlers/checkTribalWarsDeckHandler.js";
import deckCheckHandler from "./handlers/deckCheckHandler.js";
import gambaHandler from "./handlers/gambaHandler.js";
import leaderboardHandler from "./handlers/leaderboardHandler.js";
import openPackHandler from "./handlers/openPackHandler.js";
import payHandler from "./handlers/payHandler.js";
import randomChampionsMeetingHandler from "./handlers/randomChampionsMeetingHandler.js";
import sealedPoolHandler from "./handlers/sealedPoolHandler.js";
import seedGenerateHandler from "./handlers/seedGenerateHandler.js";
import setBalanceHandler from "./handlers/setBalanceHandler.js";
import timerHandler from "./handlers/timerHandler.js";

/**
 * Respond to an application command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The interaction response.
 * @internal
 */
export default function handleApplicationCommand(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): infer_<typeof interactionResponse> {
	switch (data.data.name) {
		case addBalanceDefinition.name:
			return addBalanceHandler(context, data);
		case balanceDefinition.name:
			return balanceHandler(context, data);
		case checkClassicMagicDeckDefinition.name:
			return checkClassicMagicDeckHandler(context, data);
		case checkPauperDuelCommanderDeckDefinition.name:
			return checkPauperDuelCommanderDeckHandler(data);
		case checkSealedDeckDefinition.name:
			return checkSealedDeckHandler(data);
		case checkTribalWarsDeckDefinition.name:
			return checkTribalWarsDeckHandler(context, data);
		case deckCheckDefinition.name:
			return deckCheckHandler(context, data);
		case gambaDefinition.name:
			return gambaHandler(context, data);
		case leaderboardDefinition.name:
			return leaderboardHandler(context, data);
		case openPackDefinition.name:
			return openPackHandler(context, data);
		case payDefinition.name:
			return payHandler(context, data);
		case randomChampionsMeetingDefinition.name:
			return randomChampionsMeetingHandler(data);
		case sealedPoolDefinition.name:
			return sealedPoolHandler(context, data);
		case seedGenerateDefinition.name:
			return seedGenerateHandler(data);
		case setBalanceDefinition.name:
			return setBalanceHandler(context, data);
		case timerDefinition.name:
			return timerHandler(data);
		default:
			throw new Error(`Invalid command name \`${data.data.name}\`.`);
	}
}
