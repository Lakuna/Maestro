import type { infer as infer_ } from "zod";

import { eq } from "drizzle-orm";

import type modalSubmitData from "../../discord/interactions/receivingAndResponding/modalSubmitData.js";
import type editWebhookMessageBody from "../../discord/resources/webhook/editWebhookMessageBody.js";
import type { DeepReadonly } from "../../utility/DeepReadonly.js";

import db from "../../db/db.js";
import { gambaTable, optionTable } from "../../db/schema.js";
import ComponentType from "../../discord/components/ComponentType.js";
import findComponent from "../../utility/findComponent.js";
import responseForGamba from "../../utility/responseForGamba.js";
import {
	PLACEBETMODAL_COINS_ID,
	PLACEBETMODAL_VALUE_ID
} from "../definitions/placebetmodalDefinition.js";

export default async function placebetmodalHandler(
	commandData: DeepReadonly<infer_<typeof modalSubmitData>>
): Promise<infer_<typeof editWebhookMessageBody>> {
	const valueComponent = findComponent(
		commandData.components,
		PLACEBETMODAL_VALUE_ID
	);
	if (valueComponent?.type !== ComponentType.RADIO_GROUP) {
		throw new Error(
			`Unexpected type \`${valueComponent?.type?.toString() ?? "undefined"}\` for \`${PLACEBETMODAL_VALUE_ID}\` component.`
		);
	}

	const coinsComponent = findComponent(
		commandData.components,
		PLACEBETMODAL_COINS_ID
	);
	if (coinsComponent?.type !== ComponentType.TEXT_INPUT) {
		throw new Error(
			`Unexpected type \`${coinsComponent?.type?.toString() ?? "undefined"}\` for \`${PLACEBETMODAL_COINS_ID}\` component.`
		);
	}

	const gambaId = 6;

	const [gamba] = await db
		.select()
		.from(gambaTable)
		.where(eq(gambaTable.id, gambaId));
	if (!gamba) {
		throw new Error(`Failed to fetch gamba #${gambaId.toString()}`);
	}

	const options = await db
		.select()
		.from(optionTable)
		.where(eq(optionTable.gambaId, gambaId));

	return responseForGamba(gamba, options, []);
}
