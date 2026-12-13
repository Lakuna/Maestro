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
import MessageFlag from "../../discord/resources/message/MessageFlag.js";
import findComponent from "../../utility/findComponent.js";
import responseForError from "../../utility/responseForError.js";
import responseForGamba from "../../utility/responseForGamba.js";
import waitUntil from "../../utility/waitUntil.js";
import ModalComponent from "../definitions/ModalComponent.js";

const placeBetModalHandlerDeferred = async (
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): Promise<void> => {
	try {
		const commandUser = data.member?.user ?? data.user;
		if (!commandUser?.id) {
			throw new Error("Missing user ID.");
		}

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
			ModalComponent.PLACE_BET_VALUE
		);
		if (valueComponent?.type !== ComponentType.RADIO_GROUP) {
			throw new Error(
				`Unexpected type \`${valueComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.PLACE_BET_VALUE}\` component.`
			);
		}

		const coinsComponent = findComponent(
			data.data.components,
			ModalComponent.PLACE_BET_COINS
		);
		if (coinsComponent?.type !== ComponentType.TEXT_INPUT) {
			throw new Error(
				`Unexpected type \`${coinsComponent?.type?.toString() ?? "undefined"}\` for \`${ModalComponent.PLACE_BET_COINS}\` component.`
			);
		}

		const coins = parseInt(coinsComponent.value, 10);
		if (isNaN(coins)) {
			throw new Error(
				`Invalid coin count \`${coinsComponent.value}\` (must be a number).`
			);
		}

		if (coins < 100) {
			throw new Error(
				`Invalid coin count \`${coins.toString()}\` (must be at least 100).`
			);
		}

		const [user] = await db
			.select()
			.from(usersTable)
			.where(eq(usersTable.id, commandUser.id))
			.limit(1);
		if ((user?.coins ?? 0) < coins) {
			throw new Error(
				`Not enough coins (attempted to gamble ${coins.toString()}, had ${(user?.coins ?? 0).toString()}).`
			);
		}

		const bets = await db
			.select()
			.from(betsTable)
			.where(eq(betsTable.gambaId, gambaId));

		// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
		const existingBet = bets.find((bet) => bet.userId === commandUser.id);
		if (existingBet && existingBet.optionValue !== valueComponent.value) {
			throw new Error(
				`You already have an existing bet for \`${existingBet.optionValue}\`.`
			);
		}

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

		if (gamba.isClosed) {
			throw new Error(`Gamba #${gambaId.toString()} is closed.`);
		}

		await db
			.update(usersTable)
			.set({ coins: sql`${usersTable.coins} - ${Math.round(coins)}` })
			.where(eq(usersTable.id, commandUser.id));

		const newBet = {
			coins,
			gambaId,
			optionValue: valueComponent.value ?? "null",
			userId: commandUser.id
		};
		await db
			.insert(betsTable)
			.values(newBet)
			.onConflictDoUpdate({
				set: { coins: sql`${betsTable.coins} + ${coins}` },
				target: [betsTable.gambaId, betsTable.userId]
			});

		// Update the local copy of the bets to avoid a redundant database query.
		if (existingBet) {
			existingBet.coins += coins;
		} else {
			bets.push(newBet);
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
					description:
						existingBet ?
							`Added ${coins.toString()} coins to your existing ${(existingBet.coins - coins).toString()} coin bet on \`${existingBet.optionValue}\`.`
						:	`Bet ${coins.toString()} coins on \`${valueComponent.value ?? "null"}\`.`,
					title: "Place Bet Feedback",
					type: EmbedType.RICH
				}
			],
			flags: MessageFlag.EPHEMERAL
		});
	} catch (e) {
		await createFollowupMessage(
			data.application_id,
			data.token,
			responseForError(e).data
		);
	}
};

export default function placeBetModalHandler(
	// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
	context: Context,
	data: DeepReadonly<infer_<typeof modalSubmitInteraction>>
): infer_<typeof interactionResponse> {
	waitUntil(context, placeBetModalHandlerDeferred(data));

	return { type: InteractionCallbackType.DEFERRED_UPDATE_MESSAGE };
}
