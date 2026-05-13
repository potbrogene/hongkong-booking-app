import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const EXTERNAL_API = "https://potb-utilities-api.lakbayhub.com/api/v1/signups/sales-report";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // --- Try external API first ---
    let apiSuccess = false;
    let apiData: any[] = [];

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      const res = await fetch(EXTERNAL_API, {
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        const json = await res.json();
        if (json.status && Array.isArray(json.data)) {
          apiData = json.data;
          apiSuccess = true;

          // Sync to Supabase in the background
          if (apiData.length > 0) {
            const records = apiData.map((r: any) => ({
              lead_name: r.lead_name ?? "",
              email: r.email ?? "",
              facebook_profile: r.facebook_profile ?? "",
              sales_call_date: r.sales_call_date ?? null,
              sales_closer: r.sales_closer ?? null,
              date_paid: r.date_paid ?? null,
              amount_paid: r.amount_paid ?? 0,
              payment_screenshot: Array.isArray(r.payment_screenshot) ? r.payment_screenshot : [],
              payment_link_used: r.payment_link_used ?? "",
              cluster_name: r.cluster_name ?? "",
              cluster_id: r.cluster_id ?? "",
              payment_status: r.payment_status ?? "",
              payment_option_used: Array.isArray(r.payment_option_used) ? r.payment_option_used : [],
              account_status: r.account_status ?? "",
              package_avail: r.package_avail ?? null,
              synced_at: new Date().toISOString(),
            }));

            EdgeRuntime.waitUntil(
              supabase
                .from("sales_records")
                .upsert(records, { onConflict: "email,cluster_id" })
                .then(({ error }) => { if (error) console.error("Upsert error:", error); })
            );
          }
        }
      }
    } catch (_fetchErr) {
      // fall through to Supabase fallback
    }

    if (apiSuccess) {
      return new Response(
        JSON.stringify({ status: true, source: "api", data: apiData }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // --- Fallback: read from Supabase ---
    const { data: rows, error: dbErr } = await supabase
      .from("sales_records")
      .select("lead_name, email, facebook_profile, sales_call_date, sales_closer, date_paid, amount_paid, payment_screenshot, payment_link_used, cluster_name, cluster_id, payment_status, payment_option_used, account_status, package_avail")
      .order("synced_at", { ascending: false });

    if (dbErr) throw dbErr;

    return new Response(
      JSON.stringify({ status: true, source: "cache", data: rows ?? [] }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e: any) {
    return new Response(
      JSON.stringify({ status: false, source: "error", message: e?.message ?? String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
