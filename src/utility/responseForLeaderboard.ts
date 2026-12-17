import type { infer as infer_ } from "zod";

import { desc } from "drizzle-orm";

import type { channelMessageWithSourceResponse } from "../discord/interactions/receivingAndResponding/interactionResponse.js";

import Component from "../components/definitions/Component.js";
import db from "../db/db.js";
import { usersTable } from "../db/schema.js";
import ButtonStyle from "../discord/components/ButtonStyle.js";
import ComponentType from "../discord/components/ComponentType.js";
import InteractionCallbackType from "../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import EmbedType from "../discord/resources/message/EmbedType.js";

const PAGE_SIZE = 10;

/**
 * Create a response that represents a leaderboard.
 * @param users - The users to display on the leaderboard.
 * @returns The response.
 * @internal
 */
export default async function responseForLeaderboard(
	page: number
): Promise<infer_<typeof channelMessageWithSourceResponse> & { data: object }> {
	const offset = page * PAGE_SIZE;

	const users = await db
		.select()
		.from(usersTable)
		.orderBy(desc(usersTable.coins))
		.offset(offset)
		.limit(PAGE_SIZE);

	return {
		/* eslint-disable @typescript-eslint/naming-convention */
		data: {
			components: [
				{
					components: [
						{
							custom_id: Component.LEADERBOARD_PREVIOUS,
							disabled: page < 1,
							label: "◀",
							style: ButtonStyle.SECONDARY,
							type: ComponentType.BUTTON
						},
						{
							custom_id: Component.LEADERBOARD_REFRESH,
							label: "🗘",
							style: ButtonStyle.SECONDARY,
							type: ComponentType.BUTTON
						},
						{
							custom_id: Component.LEADERBOARD_NEXT,
							disabled: users.length < PAGE_SIZE,
							label: "▶",
							style: ButtonStyle.SECONDARY,
							type: ComponentType.BUTTON
						}
					],
					type: ComponentType.ACTION_ROW
				}
			],
			embeds: [
				{
					description: users
						.map(
							// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
							(user, i) =>
								`${(1 + offset + i).toString()}. <@${user.id}> ${user.coins.toString()}`
						)
						.join("\n"),
					title: `Coins Leaderboard (Page ${(1 + page).toString()})`,
					type: EmbedType.RICH
				}
			]
		},
		type: InteractionCallbackType.CHANNEL_MESSAGE_WITH_SOURCE
		/* eslint-enable @typescript-eslint/naming-convention */
	};
}
