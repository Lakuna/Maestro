import type { infer as infer_ } from "zod";

import type editWebhookMessageBody from "../../../discord/resources/webhook/editWebhookMessageBody.js";
import type validationError from "../../../mtg/pdc/validationError.js";
import type simpleDeck from "../../../mtg/simpleDeck.js";
import type { DeepReadonly } from "../../../utility/DeepReadonly.js";

import MessageFlag from "../../../discord/resources/message/MessageFlag.js";
import parseTypeLine from "../../../mtg/parseTypeLine.js";
import Locale from "../../../mtg/pdc/Locale.js";
import validateDeck from "../../../mtg/pdc/validateDeck.js";
import stringifyDeck from "../../../mtg/stringifyDeck.js";
import makeMarkdownList from "../../../utility/makeMarkdownList.js";

const stringifyErrors = (
	errors: readonly DeepReadonly<infer_<typeof validationError>>[]
): string[] =>
	errors.map(
		(error) =>
			`${error.message}${error.cards.length ? ` ${error.message.endsWith(".") ? "Cards:" : ""}${error.cards.join(", ")}.` : ""}`
	);

/**
 * Deck check for Pauper Duel Commander.
 * @param deck - The deck to check.
 * @param commander - The name of the commander of the deck.
 * @param partner - The name of the partner commander of the deck.
 * @returns The Discord interaction response.
 * @internal
 */
export default async function pdcHandler(
	deck: DeepReadonly<infer_<typeof simpleDeck>>,
	commander: string,
	partner: string
): Promise<infer_<typeof editWebhookMessageBody>> {
	const deckNameStr =
		deck.name ?
			deck.url ?
				`[${deck.name}](${deck.url})`
			:	deck.name
		:	"`undefined`";

	const errors = [];
	const warnings = [];

	if (deck.boards["sideboard"]?.length) {
		errors.push("Pauper Duel Commander decks may not have sideboards.");
	}

	if (!commander) {
		errors.push("You must specify a commander.");
	}

	if (commander === partner) {
		errors.push("Commanders may not partner with themselves.");
	}

	const { mainboard } = deck.boards;
	if (!mainboard) {
		throw new Error("Deck is missing a mainboard.");
	}

	if (partner) {
		const commanderCard = mainboard.find(
			(cards) => cards.card.name === commander
		)?.card;

		const partnerCard = mainboard.find(
			(cards) => cards.card.name === partner
		)?.card;

		if (
			commanderCard &&
			partnerCard &&
			(!(commanderCard.text?.includes("Partner") ?? false) ||
				!(partnerCard.text?.includes("Partner") ?? false)) &&
			(!(commanderCard.text?.includes("Choose a Background") ?? false) ||
				!parseTypeLine(partnerCard.typeLine ?? "")[2].includes("Background"))
		) {
			errors.push(
				"If a partner is specified, either the commander and partner must both have partner or the commander must have choose a background and the partner must be a background."
			);
		} else {
			warnings.push(
				`Manually validate the legality of the commander pair ${commander} and ${partner}.`
			);
		}
	}

	for (const cards of mainboard) {
		if (
			cards.card.legalities?.["vintage"] !== "legal" &&
			cards.card.legalities?.["vintage"] !== "restricted"
		) {
			errors.push(
				`${cards.card.name ?? "`undefined`"} is not legal in Vintage.`
			);
		}
	}

	// Remove the commander and partner from the decklist for the PDC validator.
	const prunedDeck = {
		...deck,
		boards: {
			mainboard: mainboard.filter(
				(cards) => cards.card.name !== commander && cards.card.name !== partner
			)
		}
	} satisfies infer_<typeof simpleDeck>;

	const validation = await validateDeck({
		commander,
		decklist: stringifyDeck(prunedDeck, true),
		locale: Locale.ENGLISH,
		partner
	});

	if (!validation.success) {
		errors.push("Failed to validate.");
	}

	errors.push(...stringifyErrors(validation.data.errors));
	warnings.push(...stringifyErrors(validation.data.warnings));

	const fields = [
		{ inline: true, name: "Commander", value: commander },
		{ inline: true, name: "Partner", value: partner }
	];

	if (errors.length) {
		return {
			embeds: [
				{
					color: 0xff0000,
					description: `${deckNameStr} is not a legal Pauper Duel Commander deck.\n${makeMarkdownList(errors)}${warnings.length ? `\n\nWarnings:\n${makeMarkdownList(warnings)}` : ""}`,
					fields,
					title: "Illegal Deck"
				}
			]
		};
	}

	if (warnings.length) {
		return {
			embeds: [
				{
					color: 0xffff00,
					description: `${deckNameStr} is probably a legal Pauper Duel Commander deck.\n${makeMarkdownList(warnings)}`,
					fields,
					title: "Probably Legal Deck"
				}
			],
			flags: MessageFlag.EPHEMERAL
		};
	}

	return {
		embeds: [
			{
				color: 0x00ff00,
				description: `${deckNameStr} is a legal Pauper Duel Commander deck.`,
				fields,
				title: "Legal Deck"
			}
		],
		flags: MessageFlag.EPHEMERAL
	};
}
