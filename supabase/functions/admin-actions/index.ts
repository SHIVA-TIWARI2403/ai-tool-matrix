import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const DEFAULT_PASSCODE_SHA256 =
  "75faef4f03bcf1274767dd61544ae0767efb57b60d97d78d0d044844dd11f6ef";
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const ALLOWED_STATUSES = new Set(["pending", "approved", "rejected"]);

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  return await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function mintAdminToken(signingSecret: string): Promise<string> {
  const now = Date.now();
  const payload = { role: "admin", iat: now, exp: now + TOKEN_TTL_MS };
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await getHmacKey(signingSecret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payloadB64),
  );
  return `${payloadB64}.${toBase64Url(new Uint8Array(signature))}`;
}

async function verifyAdminToken(token: string, signingSecret: string): Promise<boolean> {
  if (!token || typeof token !== "string" || !token.includes(".")) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  try {
    const key = await getHmacKey(signingSecret);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(sigB64),
      new TextEncoder().encode(payloadB64),
    );
    if (!valid) return false;
    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(payloadJson);
    return payload?.role === "admin" && typeof payload?.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}

async function verifyPasscode(inputPasscode: string): Promise<boolean> {
  if (typeof inputPasscode !== "string" || !inputPasscode.trim()) return false;
  const trimmed = inputPasscode.trim();
  const overridePasscode = Deno.env.get("ADMIN_PASSCODE");
  const expectedHash = overridePasscode
    ? await sha256Hex(overridePasscode.trim())
    : DEFAULT_PASSCODE_SHA256;
  const actualHash = await sha256Hex(trimmed);
  return timingSafeEqualHex(actualHash, expectedHash);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: "Server configuration incomplete" }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const action = typeof body.action === "string" ? body.action : "";

  if (action === "verify") {
    const passcode = typeof body.passcode === "string" ? body.passcode : "";
    const valid = await verifyPasscode(passcode);
    if (!valid) {
      return jsonResponse({ ok: false, error: "Incorrect passcode. Access denied." }, 401);
    }
    const token = await mintAdminToken(serviceRoleKey);
    return jsonResponse({ ok: true, token });
  }

  // All subsequent admin operations require a valid signed admin token
  const token = typeof body.token === "string" ? body.token : "";
  const isTokenValid = await verifyAdminToken(token, serviceRoleKey);
  if (!isTokenValid) {
    return jsonResponse({ ok: false, error: "Admin session expired or unauthorized." }, 401);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    if (action === "dashboard_data") {
      const [subsRes, toolsRes] = await Promise.all([
        supabaseAdmin
          .from("ai_tool_subscribers")
          .select("id, email, created_at")
          .order("created_at", { ascending: false }),
        supabaseAdmin
          .from("ai_tool_submissions")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (subsRes.error) throw subsRes.error;
      if (toolsRes.error) throw toolsRes.error;

      return jsonResponse({
        ok: true,
        subscribers: subsRes.data || [],
        submissions: toolsRes.data || [],
      });
    }

    if (action === "update_submission_status") {
      const id = typeof body.id === "string" ? body.id.trim() : "";
      const status = typeof body.status === "string" ? body.status.trim() : "";
      if (!id || !ALLOWED_STATUSES.has(status)) {
        return jsonResponse({ ok: false, error: "Invalid submission ID or status." }, 400);
      }

      const { data, error } = await supabaseAdmin
        .from("ai_tool_submissions")
        .update({ status })
        .eq("id", id)
        .select()
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        return jsonResponse({ ok: false, error: "Submission not found." }, 404);
      }

      return jsonResponse({ ok: true, submission: data });
    }

    if (action === "delete_submission") {
      const id = typeof body.id === "string" ? body.id.trim() : "";
      if (!id) {
        return jsonResponse({ ok: false, error: "Missing submission ID." }, 400);
      }

      const { data, error } = await supabaseAdmin
        .from("ai_tool_submissions")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        return jsonResponse({ ok: false, error: "Submission not found." }, 404);
      }

      return jsonResponse({ ok: true, deletedId: data.id });
    }

    if (action === "delete_subscriber") {
      const id = typeof body.id === "string" ? body.id.trim() : "";
      if (!id) {
        return jsonResponse({ ok: false, error: "Missing subscriber ID." }, 400);
      }

      const { data, error } = await supabaseAdmin
        .from("ai_tool_subscribers")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        return jsonResponse({ ok: false, error: "Subscriber not found." }, 404);
      }

      return jsonResponse({ ok: true, deletedId: data.id });
    }

    if (action === "direct_add_tool") {
      const tool = (body.toolData || {}) as Record<string, unknown>;
      const name = typeof tool.name === "string" ? tool.name.trim() : "";
      const category = typeof tool.category === "string" ? tool.category.trim() : "";
      const pricingType = typeof tool.pricingType === "string" ? tool.pricingType.trim() : "";
      const websiteUrl = typeof tool.websiteUrl === "string" ? tool.websiteUrl.trim() : "";

      if (!name || !category || !pricingType || !/^https?:\/\//i.test(websiteUrl)) {
        return jsonResponse(
          { ok: false, error: "Valid name, category, pricing model, and http(s) website URL are required." },
          400,
        );
      }

      const { data, error } = await supabaseAdmin
        .from("ai_tool_submissions")
        .insert([
          {
            name,
            category,
            pricing_type: pricingType,
            starting_price: typeof tool.startingPrice === "string" ? tool.startingPrice.trim() : "Free",
            free_tier_details: typeof tool.freeTierDetails === "string" ? tool.freeTierDetails.trim() : "Available",
            website_url: websiteUrl,
            tagline: typeof tool.tagline === "string" ? tool.tagline.trim() : "",
            creator_email:
              typeof tool.creatorEmail === "string" && tool.creatorEmail.trim()
                ? tool.creatorEmail.trim()
                : "admin@toolmatrix.ai",
            status: "approved",
          },
        ])
        .select()
        .single();

      if (error) throw error;
      return jsonResponse({ ok: true, submission: data });
    }

    return jsonResponse({ ok: false, error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    console.error("admin-actions error:", err);
    return jsonResponse({ ok: false, error: err instanceof Error ? err.message : "Database operation failed" }, 500);
  }
});
