import type { Context } from "hono";
import type { infer as infer_ } from "zod";

import { eq, sql } from "drizzle-orm";

import type { modalSubmitInteraction } from "../../discord/interactions/receivingAndResponding/interaction.js";
import type interactionResponse from "../../discord/interactions/receivingAndResponding/interactionResponse.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import db from "../../db/db.js";
import {
	betsTable,
	gambasTable,
	optionsTable,
	usersTable
} from "../../db/schema.js";
import ComponentType from "../../discord/components/ComponentType.js";
import createFollowupMessage from "../../discord/interactions/receivingAndResponding/createFollowupMessage.js";
import editOriginalInteractionResponse from "../../discord/interactions/receivingAndResponding/editOriginalInteractionResponse.js";
import InteractionCallbackType from "../../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import EmbedType from "../../discord/resources/message/EmbedType.js";
import Permissions from "../../discord/topics/permissions/Permissions.js";
import findComponent from "../../utility/findComponent.js";
import responseForError from "../../utility/responseForError.js";
import responseForGamba, {
	TAKEOUT_RATE
} from "../../utility/responseForGamba.js";
import waitUntil from "../../utility/waitUntil.js";
import ModalComponent from "../definitions/ModalComponent.js";

const callBetModalHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): Promise<void> => {
	try {
		if (!data.message) {
			throw new Error("No message.");
		}

		const [embed] = data.message.embeds;
		if (!embed) {
			throw new Error("No embed.");
		}

		if (!embed.title) {
			throw new Error("No embed title.");
		}

		const matches = /(?<gambaId>-?\d+)/u.exec(embed.title);
		const gambaId = parseInt(matches?.groups?.["gambaId"] ?? "", 10);
		if (isNaN(gambaId)) {
			throw new Error("Invalid gambling instance ID in embed title.");
		}

		const valueComponent = findComponent(
			data.data.components,
			ModalComponent.CALL_BET_VALUE
		);
		if (valueComponent?.type !== ComponentType.RADIO_GROUP) {
			throw new Error(
				`Unexpected type \`${valueComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.CALL_BET_VALUE}\` component.`
			);
		}

		const bets = await db
			.select()
			.from(betsTable)
			.where(eq(betsTable.gambaId, gambaId));

		const [gamba] = await db
			.select()
			.from(gambasTable)
			.where(eq(gambasTable.id, gambaId));
		if (!gamba) {
			throw new Error(`Failed to fetch gamba #${gambaId.toString()}.`);
		}

		if (gamba.winningOptionValue) {
			throw new Error(`Gamba #${gambaId.toString()} has already been called.`);
		}

		if (!gamba.isClosed) {
			throw new Error(`Gamba #${gambaId.toString()} isn't closed.`);
		}

		await db
			.update(gambasTable)
			.set({ winningOptionValue: valueComponent.value })
			.where(eq(gambasTable.id, gambaId));

		// Update the local copy of the gambling instance to avoid a redundant database query.
		gamba.winningOptionValue = valueComponent.value;

		// Pay out winnings.
		// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
		const gambaPool = bets.reduce((out, bet) => out + bet.coins, 0);
		const netPool = gambaPool * (1 - TAKEOUT_RATE);
		const winningBets = bets.filter(
			// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
			(bet) => bet.optionValue === valueComponent.value
		);
		// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
		const winningPool = winningBets.reduce((out, bet) => out + bet.coins, 0);
		const betReturn = (coins: number): number =>
			Math.round(Math.min((coins / winningPool) * netPool, coins * (10 / 9)));
		for (const bet of winningBets) {
			// eslint-disable-next-line no-await-in-loop
			await db
				.update(usersTable)
				.set({ coins: sql`${usersTable.coins} + ${betReturn(bet.coins)}` })
				.where(eq(usersTable.id, bet.userId));
		}

		const options = await db
			.select()
			.from(optionsTable)
			.where(eq(optionsTable.gambaId, gambaId));

		await editOriginalInteractionResponse(
			data.application_id,
			data.token,
			responseForGamba(gamba, options, bets).data
		);

		await createFollowupMessage(data.application_id, data.token, {
			embeds: [
				{
					description: winningBets
						.map(
							// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
							(bet) =>
								`- <@${bet.userId}> won ${betReturn(bet.coins).toString()} coins.`
						)
						.join("\n"),
					title: `Gambling Instance #${gambaId.toString()} Payouts`,
					type: EmbedType.RICH
				}
			]
		});
	} catch (e) {
		await createFollowupMessage(
			data.application_id,
			data.token,
			responseForError(e).data
		);
	}
};

export default function callBetModalHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): infer_<typeof interactionResponse> {
	if (
		!(BigInt(data.member?.permissions ?? 0) & BigInt(Permissions.ADMINISTRATOR))
	) {
		throw new Error("Only administrators can use this command.");
	}

	waitUntil(context, callBetModalHandlerDeferred(data));

	return { type: InteractionCallbackType.DEFERRED_UPDATE_MESSAGE };
}
