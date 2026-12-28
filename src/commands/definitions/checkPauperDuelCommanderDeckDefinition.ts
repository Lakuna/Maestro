import type CreateGlobalApplicationCommandParams from "../../discord/interactions/applicationCommands/CreateGlobalApplicationCommandParams.js";

import ApplicationCommandType from "../../discord/interactions/applicationCommands/ApplicationCommandType.js";

/**
 * The `Check Pauper Duel Commander Deck` message command definition.
 * @internal
 */
const checkPauperDuelCommanderDeckDefinition = {
	name: "Check Pauper Duel Commander Deck",
	type: ApplicationCommandType.MESSAGE
} satisfies CreateGlobalApplicationCommandParams;

export default checkPauperDuelCommanderDeckDefinition;
