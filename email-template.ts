import {
  definitions,
  problem,
  type SmsEvent,
  type Template,
} from "./sms-templates";
export type EmailTemplate = Template & { subject: string };
export function emailDefault(event: SmsEvent): EmailTemplate {
  return {
    enabled: true,
    subject: "بالرین | " + definitions[event].title,
    text:
      "سلام،\n\n" +
      definitions[event].text.replace("بالرین | ", "") +
      "\n\nبوتیک بالرین",
  };
}
export function emailProblem(event: SmsEvent, subject: string, text: string) {
  if (!subject.trim() || subject.length > 150 || /[\r\n{}]/.test(subject))
    return "موضوع ثابت و تک‌خطی، حداکثر ۱۵۰ نویسه وارد کنید.";
  return problem(event, text, 5000);
}
