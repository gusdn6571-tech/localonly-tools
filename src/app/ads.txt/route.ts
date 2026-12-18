import { ADSENSE_CLIENT } from "@/lib/site";

export const dynamic = "force-static";

/**
 * AdSense checks /ads.txt to confirm who may sell ads on the site. The line is built from
 * NEXT_PUBLIC_ADSENSE_CLIENT, so the file stays empty until a publisher ID is configured.
 */
export function GET() {
  const publisher = ADSENSE_CLIENT.replace(/^ca-/, "");
  const body = publisher ? `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n` : "";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
