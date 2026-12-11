import type { infer as infer_ } from "zod";

import { eq } from "drizzle-orm";

import type modalSubmitData from "../../discord/interactions/receivingAndResponding/modalSubmitData.js";
import type message from "../../discord/resources/message/message.js";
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
	commandData: DeepReadonly<infer_<typeof modalSubmitData>>,
	commandMessage?: DeepReadonly<infer_<typeof message>>
): Promise<infer_<typeof editWebhookMessageBody>> {
	if (!commandMessage) {
		throw new Error("No message.");
	}

	const [embed] = commandMessage.embeds;
	if (!embed) {
		throw new Error("No embed.");
	}

	if (!embed.title) {
		throw new Error("No embed title.");
	}

	const matches = /(?<gambaId>-?\d+)/u.exec(embed.title);
	const gambaId = parseInt(matches?.groups?.["gambaId"] ?? "", 10) - 1;
	if (isNaN(gambaId)) {
		throw new Error("Invalid gambling instance ID in embed title.");
	}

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
