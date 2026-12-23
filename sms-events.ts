import type { Prisma } from "@prisma/client";
import { db, check } from "./lib";
import { deliverSms } from "./sms-config";
import {
  definitions,
  events,
  problem,
  render,
  type Token,
  type SmsEvent,
  type Template,
} from "./sms-templates";
import { z } from "zod";
const prefix = "private.template.";
export async function template(event: SmsEvent): Promise<Template> {
  const row = await db.setting.findUnique({ where: { id: prefix + event } });
  return row
    ? JSON.parse(row.value)
    : { enabled: true, text: definitions[event].text };
}
export async function saveTemplate(
  t: Prisma.TransactionClient,
  b: Record<string, string>,
) {
  const event = z.enum(events).parse(b.id);
  const text = z.string().trim().max(480).parse(b.text);
  check(!problem(event, text));
  const enabled = z.boolean().parse(b.enabled);
  const id = prefix + event,
    value = JSON.stringify({ text, enabled });
  await t.setting.upsert({
    where: { id },
    create: { id, value },
    update: { value },
  });
}
export async function eventSms(
  phone: string,
  event: SmsEvent,
  values: Partial<Record<Token, string>>,
  spec?: Template,
) {
  const config = spec ?? (await template(event));
  if (!config.enabled)
    return { success: false, simulated: false, skipped: true };
  return {
    ...(await deliverSms(
      phone,
      definitions[event].title,
      render(config.text, values),
    )),
    skipped: false,
  };
}
