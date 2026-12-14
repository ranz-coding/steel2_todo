const CAPACITOR_ANDROID_ORIGIN = "https://localhost";

export const corsHeaders = {
  "Access-Control-Allow-Origin": CAPACITOR_ANDROID_ORIGIN,
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function handleCorsPreflight(request) {
  if (request.method !== "OPTIONS") {
    return null;
  }

  return new Response(null, { status: 204, headers: corsHeaders });
}
