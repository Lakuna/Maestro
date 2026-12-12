import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type { applicationCommandInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import ApplicationCommandOptionType from "../../discord/interactions/applicationCommands/ApplicationCommandOptionType.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import EmbedType from "../../discord/resources/message/EmbedType.js";
import informDeck from "../../mtg/informDeck.js";
import poolFromPacks from "../../mtg/poolFromPacks.js";
import stringifyDeck from "../../mtg/stringifyDeck.js";
import responseForError from "../../utility/responseForError.js";
import stringToSeeds from "../../utility/stringToSeeds.js";
import waitUntil from "../../utility/waitUntil.js";

const sealedPoolHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): Promise<void> => {
	try {
		const setOption = data.data.options?.find(
			({ name, type }) =>
				name === "set" && type === ApplicationCommandOptionType.STRING
		);
		const setCode =
			typeof setOption?.value === "string" ?
				setOption.value.toLowerCase()
			:	void 0;
		if (!setCode) {
			throw new Error("No set code was given.");
		}

		const seedsOption = data.data.options?.find(
			({ name, type }) =>
				name === "seeds" && type === ApplicationCommandOptionType.STRING
		);
		const seedsStr =
			typeof seedsOption?.value === "string" ? seedsOption.value : void 0;
		if (!seedsStr) {
			throw new Error("No seeds were given.");
		}

		const seeds = stringToSeeds(seedsStr);
		if (!seeds.length) {
			throw new Error("No seeds were given.");
		}

		const pool = poolFromPacks(setCode, seeds);
		const deck = await informDeck({
			boards: { mainboard: pool },
			name: "Sealed Deck Pool"
		});

		await editOriginalInteractionResponse(data.application_id, data.token, {
			embeds: [
				{
					description: `\`\`\`\n${stringifyDeck(deck)}\n\`\`\``,
					fields: [
						{
							inline: true,
							name: "Seeds",
							value: seeds.map((seed) => `\`${seed.toString()}\``).join(", ")
						}
					],
					title: deck.name,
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
 * Handle the `sealedpool` command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function sealedPoolHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): infer_<typeof interactionResponse> {
	waitUntil(context, sealedPoolHandlerDeferred(data));

	return { type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE };
}
