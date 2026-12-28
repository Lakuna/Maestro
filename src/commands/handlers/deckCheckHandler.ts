import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import type applicationCommandInteractionDataOption from "../../discord/interactions/receivingAndResponding/applicationCommandInteractionDataOption.js";
import type { applicationCommandInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type editWebhookMessageBody from "../../discord/resources/webhook/editWebhookMessageBody.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import ComponentType from "../../discord/components/ComponentType.js";
import TextInputStyle from "../../discord/components/TextInputStyle.js";
import ApplicationCommandOptionType from "../../discord/interactions/applicationCommands/ApplicationCommandOptionType.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import MessageFlag from "../../discord/resources/message/MessageFlag.js";
import Modal from "../../modals/definitions/Modal.js";
import ModalComponent from "../../modals/definitions/ModalComponent.js";
import getDeck from "../../moxfield/getDeck.js";
import simplifyDeck from "../../mtg/simplifyDeck.js";
import responseForError from "../../utility/responseForError.js";
import stringToSeeds from "../../utility/stringToSeeds.js";
import waitUntil from "../../utility/waitUntil.js";
import checkPauperDuelCommanderDeckHandler from "./checkPauperDuelCommanderDeckHandler.js";
import checkSealedDeckHandler from "./checkSealedDeckHandler.js";
import classicHandler from "./deckcheck/classicHandler.js";
import pdcHandler from "./deckcheck/pdcHandler.js";
import sealedHandler from "./deckcheck/sealedHandler.js";
import tribalHandler from "./deckcheck/tribalHandler.js";

const deckCheckHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>,
	subcommandOption: DeepReadonly<
		infer_<ReturnType<typeof applicationCommandInteractionDataOption.partial>>
	>,
	url: string
): Promise<void> => {
	try {
		const id = /https:\/\/moxfield\.com\/decks\/(?<id>.*)/u.exec(url)?.groups?.[
			"id"
		];
		if (!id) {
			throw new Error("Invalid URL.");
		}

		const deck = simplifyDeck(await getDeck(id));
		let body: DeepReadonly<infer_<typeof editWebhookMessageBody>> | undefined =
			void 0;
		switch (subcommandOption.name) {
			case "classic":
				body = classicHandler(deck);
				break;
			case "pdc": {
				const commanderOption = subcommandOption.options?.find(
					({ name, type }) =>
						name === "commander" && type === ApplicationCommandOptionType.STRING
				);
				const commander =
					typeof commanderOption?.value === "string" ?
						commanderOption.value
					:	void 0;

				const partnerOption = subcommandOption.options?.find(
					({ name, type }) =>
						name === "partner" && type === ApplicationCommandOptionType.STRING
				);
				const partner =
					typeof partnerOption?.value === "string" ?
						partnerOption.value
					:	void 0;

				body = await pdcHandler(deck, commander ?? "", partner ?? "");
				break;
			}
			case "sealed": {
				const setOption = subcommandOption.options?.find(
					({ name, type }) =>
						name === "set" && type === ApplicationCommandOptionType.STRING
				);
				const set =
					typeof setOption?.value === "string" ? setOption.value : void 0;

				const seedsOption = subcommandOption.options?.find(
					({ name, type }) =>
						name === "seeds" && type === ApplicationCommandOptionType.STRING
				);
				const seeds =
					typeof seedsOption?.value === "string" ? seedsOption.value : void 0;

				body = sealedHandler(deck, set ?? "", stringToSeeds(seeds ?? ""));
				break;
			}
			case "tribal":
				body = await tribalHandler(deck);
				break;
			default:
				throw new Error(
					`Unhandled subcommand \`${subcommandOption.name ?? "undefined"}\`.`
				);
		}

		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			body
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
 * Handle the `deckcheck` command.
 * @param context - The Hono context.
 * @param data - The application command data.
 * @returns The Discord interaction response.
 * @internal
 */
export default function deckCheckHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof applicationCommandInteraction>>
): infer_<typeof interactionResponse> {
	const subcommandOption = data.data.options?.find(
		({ type }) => type === ApplicationCommandOptionType.SUB_COMMAND
	);
	if (typeof subcommandOption?.name !== "string") {
		throw new Error("Invalid subcommand name.");
	}

	const urlOption = subcommandOption.options?.find(
		({ name, type }) =>
			name === "url" && type === ApplicationCommandOptionType.STRING
	);

	// If the URL option isn't filled out, open a modal to accept the decklist.
	if (typeof urlOption?.value === "undefined") {
		switch (subcommandOption.name) {
			case "classic":
				return {
					/* eslint-disable @typescript-eslint/naming-convention */
					data: {
						components: [
							{
								component: {
									custom_id: ModalComponent.CHECK_CLASSIC_MAGIC_DECK_DECKLIST,
									style: TextInputStyle.PARAGRAPH,
									type: ComponentType.TEXT_INPUT
								},
								description:
									"The decklist in Moxfield, Arena, MTGO, or plain text format.",
								label: "Decklist",
								type: ComponentType.LABEL
							}
						],
						custom_id: Modal.CHECK_CLASSIC_MAGIC_DECK,
						title: "Check Classic Magic Deck"
					},
					type: InteractionCallbackType.MODAL
					/* eslint-enable @typescript-eslint/naming-convention */
				};
			case "pdc": {
				const commanderOption = subcommandOption.options?.find(
					({ name, type }) =>
						name === "commander" && type === ApplicationCommandOptionType.STRING
				);
				const commander =
					typeof commanderOption?.value === "string" ?
						commanderOption.value
					:	void 0;

				const partnerOption = subcommandOption.options?.find(
					({ name, type }) =>
						name === "partner" && type === ApplicationCommandOptionType.STRING
				);
				const partner =
					typeof partnerOption?.value === "string" ?
						partnerOption.value
					:	void 0;

				return checkPauperDuelCommanderDeckHandler(
					data,
					commander,
					partner,
					""
				);
			}
			case "sealed": {
				const setOption = subcommandOption.options?.find(
					({ name, type }) =>
						name === "set" && type === ApplicationCommandOptionType.STRING
				);
				const set =
					typeof setOption?.value === "string" ? setOption.value : void 0;

				const seedsOption = subcommandOption.options?.find(
					({ name, type }) =>
						name === "seeds" && type === ApplicationCommandOptionType.STRING
				);
				const seeds =
					typeof seedsOption?.value === "string" ? seedsOption.value : void 0;

				return checkSealedDeckHandler(data, set, seeds, "");
			}
			case "tribal":
				return {
					/* eslint-disable @typescript-eslint/naming-convention */
					data: {
						components: [
							{
								component: {
									custom_id: ModalComponent.CHECK_TRIBAL_WARS_DECK_DECKLIST,
									style: TextInputStyle.PARAGRAPH,
									type: ComponentType.TEXT_INPUT
								},
								description:
									"The decklist in Moxfield, Arena, MTGO, or plain text format.",
								label: "Decklist",
								type: ComponentType.LABEL
							}
						],
						custom_id: Modal.CHECK_TRIBAL_WARS_DECK,
						title: "Check Classic Magic Deck"
					},
					type: InteractionCallbackType.MODAL
					/* eslint-enable @typescript-eslint/naming-convention */
				};
			default:
				throw new Error(
					`Unhandled subcommand \`${subcommandOption.name ?? "undefined"}\`.`
				);
		}
	}

	if (typeof urlOption.value !== "string") {
		throw new Error("Invalid URL value.");
	}

	waitUntil(
		context,
		deckCheckHandlerDeferred(data, subcommandOption, urlOption.value)
	);

	return {
		data: { flags: MessageFlag.EPHEMERAL },
		type: InteractionCallbackType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE
	};
}
