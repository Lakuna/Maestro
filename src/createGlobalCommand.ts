import "dotenv/config";

import addBalanceDefinition from "./commands/definitions/addBalanceDefinition.js";
import balanceDefinition from "./commands/definitions/balanceDefinition.js";
import checkClassicMagicDeckDefinition from "./commands/definitions/checkClassicMagicDeckDefinition.js";
import checkPauperDuelCommanderDeckDefinition from "./commands/definitions/checkPauperDuelCommanderDeckDefinition.js";
import checkSealedDeckDefinition from "./commands/definitions/checkSealedDeckDefinition.js";
import checkTribalWarsDeckDefinition from "./commands/definitions/checkTribalWarsDeckDefinition.js";
import deckCheckDefinition from "./commands/definitions/deckCheckDefinition.js";
import gambaDefinition from "./commands/definitions/gambaDefinition.js";
import leaderboardDefinition from "./commands/definitions/leaderboardDefinition.js";
import openPackDefinition from "./commands/definitions/openPackDefinition.js";
import payDefinition from "./commands/definitions/payDefinition.js";
import randomChampionsMeetingDefinition from "./commands/definitions/randomChampionsMeetingDefinition.js";
import sealedPoolDefinition from "./commands/definitions/sealedPoolDefinition.js";
import seedGenerateDefinition from "./commands/definitions/seedGenerateDefinition.js";
import setBalanceDefinition from "./commands/definitions/setBalanceDefinition.js";
import timerDefinition from "./commands/definitions/timerDefinition.js";
import createGlobalApplicationCommand from "./discord/interactions/applicationCommands/createGlobalApplicationCommand.js";

const [, , ...nameParts] = process.argv;
const name = nameParts.join(" ");
if (!name) {
	throw new Error("Missing command name.");
}

const definitions = [
	addBalanceDefinition,
	balanceDefinition,
	checkClassicMagicDeckDefinition,
	checkPauperDuelCommanderDeckDefinition,
	checkSealedDeckDefinition,
	checkTribalWarsDeckDefinition,
	deckCheckDefinition,
	gambaDefinition,
	openPackDefinition,
	leaderboardDefinition,
	payDefinition,
	randomChampionsMeetingDefinition,
	sealedPoolDefinition,
	seedGenerateDefinition,
	setBalanceDefinition,
	timerDefinition
];
// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
const definition = definitions.find((value) => value.name === name);
if (!definition) {
	throw new Error(
		// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
		`Unknown command name \`${name}\` (expected one of ${definitions.map((value) => `\`${value.name}\``).join(", ")}).`
	);
}

await createGlobalApplicationCommand(definition);
