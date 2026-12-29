/**
 * Serves /llms.txt, the site's summary for AI assistants.
 *
 * @module
 */

import { llmsText } from "@/components/seo/llms-text";

/** Force static generation - required for the static export (`output: "export"`). */
export const dynamic = "force-static";

/** Answers with the summary as plain text. */
export function GET(): Response {
  return new Response(llmsText(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
