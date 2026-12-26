import "server-only";

export type OutgoingEmail = {
  to: string;
  subject: string;
  text: string;
};

/**
 * Sends transactional email. No provider is configured yet (an open item for launch), so
 * messages are logged. The log records the subject and recipient domain only, never the body
 * or the full address.
 */
export async function sendEmail(message: OutgoingEmail): Promise<void> {
  const domain = message.to.split("@")[1] ?? "unknown";
  console.info(
    `[email] subject="${message.subject}" recipientDomain=${domain} (no provider configured)`,
  );
}
