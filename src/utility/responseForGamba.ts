import type { infer as infer_ } from "zod";

import { BigNumber } from "@lakuna/umath";

import type { betsTable, gambasTable, optionsTable } from "../db/schema.js";
import type { channelMessageWithSourceResponse } from "../discord/interactions/receivingAndResponding/interactionResponse.js";

import Component from "../components/definitions/Component.js";
import ButtonStyle from "../discord/components/ButtonStyle.js";
import ComponentType from "../discord/components/ComponentType.js";
import InteractionCallbackType from "../discord/interactions/receivingAndResponding/InteractionCallbackType.js";
import EmbedType from "../discord/resources/message/EmbedType.js";

export const TAKEOUT_RATE = 0; // Usually somewhere around 15% or 20%.
const MIN_ODDS = new BigNumber(1, 9);

/**
 * Create an embed that represents a gambling instance.
 * @param gamba - The gambling instance.
 * @param options - The options on the gambling instance.
 * @param bets - The bets on the options on the gambling instance.
 * @returns The embed.
 * @internal
 */
export default function responseForGamba(
	gamba: Readonly<typeof gambasTable.$inferSelect>,
	options: readonly Readonly<typeof optionsTable.$inferSelect>[],
	bets: readonly Readonly<typeof betsTable.$inferSelect>[]
): infer_<typeof channelMessageWithSourceResponse> & { data: object } {
	const gambaPool = bets
		.filter((bet) => bet.gambaId === gamba.id)
		.reduce((out, bet) => out + bet.coins, 0);
	const netPool = gambaPool * (1 - TAKEOUT_RATE);

	return {
		/* eslint-disable @typescript-eslint/naming-convention */
		data: {
			components: [
				{
					components: [
						{
							custom_id: Component.GAMBA_PLACE_BET,
							disabled: gamba.isClosed,
							label: "Place Bet",
							style: ButtonStyle.PRIMARY,
							type: ComponentType.BUTTON
						},
						{
							custom_id: Component.GAMBA_CLOSE,
							disabled: gamba.isClosed,
							label: "Close",
							style: ButtonStyle.SECONDARY,
							type: ComponentType.BUTTON
						},
						{
							custom_id: Component.GAMBA_OPEN,
							disabled: !gamba.isClosed || gamba.winningOptionValue !== null,
							label: "Open",
							style: ButtonStyle.SECONDARY,
							type: ComponentType.BUTTON
						},
						{
							custom_id: Component.GAMBA_CALL,
							disabled: !gamba.isClosed || gamba.winningOptionValue !== null,
							label: "Call",
							style: ButtonStyle.SECONDARY,
							type: ComponentType.BUTTON
						},
						{
							custom_id: Component.GAMBA_CANCEL,
							disabled: !gamba.isClosed || gamba.winningOptionValue !== null,
							label: "Cancel",
							style: ButtonStyle.DANGER,
							type: ComponentType.BUTTON
						}
					],
					type: ComponentType.ACTION_ROW
				}
			],
			embeds: [
				{
					description: `${
						gamba.winningOptionValue ? `${gamba.winningOptionValue} won.`
						: gamba.isClosed ? `Waiting for result.`
						: `Open for betting.`
					} ${netPool.toString()} coin pool.`,
					fields: options.map((option) => {
						const optionPool = bets
							.filter(
								(bet) =>
									bet.gambaId === option.gambaId &&
									bet.optionValue === option.value
							)
							.reduce((out, bet) => out + bet.coins, 0);
						const distributablePool = netPool - optionPool;
						const rawOdds = new BigNumber(
							distributablePool,
							Math.max(optionPool, 1)
						).limitDenominator(9);
						const odds =
							rawOdds.toNumber() < MIN_ODDS.toNumber() ? MIN_ODDS : rawOdds;

						return {
							inline: true,
							name: option.value,
							value: `${odds.numerator.toString()}-${odds.denominator.toString()}`
						};
					}),
					title: `Gambling Instance #${gamba.id.toString()}`,
					type: EmbedType.RICH
				}
			]
		},
		type: InteractionCallbackType.CHANNEL_MESSAGE_WITH_SOURCE
		/* eslint-enable @typescript-eslint/naming-convention */
	};
}
