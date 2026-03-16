import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PF_FEED_URL =
  "https://www.pfconcept.com/portal/datafeed/printpricefeed_cc6ea549_c662_e299_b714_db3650bf8416_v3.json";

const COLOR_HEX_MAP: Record<string, string> = {
  White: "#FFFFFF",
  Black: "#1a1a1a",
  Red: "#DC2626",
  Blue: "#2563EB",
  Navy: "#1E3A5F",
  Green: "#16A34A",
  Yellow: "#EAB308",
  Orange: "#EA580C",
  Pink: "#EC4899",
  Grey: "#6B7280",
  Gray: "#6B7280",
  Brown: "#92400E",
  Silver: "#C0C0C0",
  Gold: "#D4AF37",
  Purple: "#7C3AED",
  Turquoise: "#06B6D4",
  Burgundy: "#800020",
  Coral: "#FF7F50",
  Olive: "#808000",
  Teal: "#0D9488",
  Charcoal: "#36454F",
  Maroon: "#800000",
  Natural: "#F5F0E8",
};

function resolveHex(colorDesc: string): string {
  const normalized = (colorDesc || "").trim();
  if (COLOR_HEX_MAP[normalized]) return COLOR_HEX_MAP[normalized];
  for (const [key, value] of Object.entries(COLOR_HEX_MAP)) {
    if (normalized.toLowerCase().includes(key.toLowerCase())) return value;
  }
  return "#9CA3AF";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const anonClient = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
    } = await anonClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: adminProfile } = await supabase
      .from("admin_profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (!adminProfile) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: logEntry, error: logErr } = await supabase
      .from("pf_sync_log")
      .insert({ status: "in_progress" })
      .select("id")
      .single();

    if (logErr) {
      return new Response(
        JSON.stringify({ error: "Failed to create sync log", detail: logErr.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const logId = logEntry.id;

    let feedData;
    try {
      const feedRes = await fetch(PF_FEED_URL);
      if (!feedRes.ok) throw new Error(`Feed returned ${feedRes.status}`);
      feedData = await feedRes.json();
    } catch (fetchErr) {
      const msg = fetchErr instanceof Error ? fetchErr.message : "Feed fetch failed";
      await supabase
        .from("pf_sync_log")
        .update({ status: "error", error_message: msg })
        .eq("id", logId);
      return new Response(JSON.stringify({ error: msg }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const models =
      feedData?.pfcProductfeed?.productfeed?.models ??
      feedData?.models ??
      [];

    if (!Array.isArray(models) || models.length === 0) {
      await supabase
        .from("pf_sync_log")
        .update({ status: "error", error_message: "No models found in feed" })
        .eq("id", logId);
      return new Response(
        JSON.stringify({ error: "No models found in feed data" }),
        { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const categoriesMap = new Map<string, { group_code: string; group_desc: string; cat_code: string; cat_desc: string }>();
    const modelRows: Record<string, unknown>[] = [];
    const itemRows: Record<string, unknown>[] = [];

    for (const modelEntry of models) {
      const model = modelEntry?.model ?? modelEntry;
      const modelCode = model?.modelCode ?? model?.model_code ?? "";
      if (!modelCode) continue;

      const items = model?.items ?? [];
      const firstItem = items[0]?.item ?? items[0] ?? {};

      const catData = firstItem?.categoryData ?? firstItem?.category_data ?? {};
      const groupCode = catData?.groupCode ?? catData?.group_code ?? "";
      const groupDesc = catData?.groupDesc ?? catData?.group_desc ?? "";
      const catCode = catData?.catCode ?? catData?.cat_code ?? "";
      const catDesc = catData?.catDesc ?? catData?.cat_desc ?? "";

      if (groupCode && catCode) {
        const catKey = `${groupCode}__${catCode}`;
        if (!categoriesMap.has(catKey)) {
          categoriesMap.set(catKey, { group_code: groupCode, group_desc: groupDesc, cat_code: catCode, cat_desc: catDesc });
        }
      }

      const mainImage = firstItem?.mainImage ?? firstItem?.main_image ?? firstItem?.images?.[0] ?? "";

      modelRows.push({
        model_code: modelCode,
        model_name: model?.description ?? model?.modelName ?? "",
        ext_description: model?.extDesc ?? model?.ext_description ?? "",
        brand: firstItem?.brandName ?? firstItem?.brand ?? "",
        main_image: typeof mainImage === "string" ? mainImage : "",
        category_group_code: groupCode,
        category_cat_code: catCode,
        category_group_desc: groupDesc,
        category_cat_desc: catDesc,
        item_count: items.length,
        raw_data: model,
        updated_at: new Date().toISOString(),
      });

      for (const itemEntry of items) {
        const item = itemEntry?.item ?? itemEntry;
        const itemCode = item?.itemCode ?? item?.item_code ?? "";
        if (!itemCode) continue;

        const colorData = item?.colorData ?? item?.color_data ?? {};
        const colorDesc = colorData?.colorDesc ?? colorData?.color_desc ?? item?.colorDescription ?? "";
        const colorGroup = colorData?.colorGroup ?? colorData?.color_group ?? "";

        const itemImages: string[] = [];
        const imgList = item?.images ?? item?.imageList ?? [];
        if (Array.isArray(imgList)) {
          for (const img of imgList) {
            const name = typeof img === "string" ? img : img?.imageName ?? img?.image_name ?? "";
            if (name) itemImages.push(name);
          }
        }
        if (itemImages.length === 0 && mainImage) {
          itemImages.push(typeof mainImage === "string" ? mainImage : "");
        }

        itemRows.push({
          item_code: itemCode,
          model_code: modelCode,
          color_code: colorData?.colorCode ?? colorData?.color_code ?? "",
          color_desc: colorDesc,
          color_hex: resolveHex(colorDesc),
          color_group: colorGroup,
          material: item?.material ?? "",
          country_of_origin: item?.countryOfOrigin ?? item?.country_of_origin ?? "",
          images: itemImages,
        });
      }
    }

    const categoryRows = Array.from(categoriesMap.values());

    if (categoryRows.length > 0) {
      const batchSize = 500;
      for (let i = 0; i < categoryRows.length; i += batchSize) {
        const batch = categoryRows.slice(i, i + batchSize);
        await supabase.from("pf_categories").upsert(batch, {
          onConflict: "group_code,cat_code",
          ignoreDuplicates: false,
        });
      }
    }

    const modelBatchSize = 200;
    for (let i = 0; i < modelRows.length; i += modelBatchSize) {
      const batch = modelRows.slice(i, i + modelBatchSize);
      await supabase.from("pf_models").upsert(batch, {
        onConflict: "model_code",
        ignoreDuplicates: false,
      });
    }

    const modelIds = new Map<string, string>();
    const allModelCodes = modelRows.map((m) => m.model_code as string);
    for (let i = 0; i < allModelCodes.length; i += 500) {
      const batch = allModelCodes.slice(i, i + 500);
      const { data: existingModels } = await supabase
        .from("pf_models")
        .select("id, model_code")
        .in("model_code", batch);
      if (existingModels) {
        for (const m of existingModels) {
          modelIds.set(m.model_code, m.id);
        }
      }
    }

    const itemRowsWithModelId = itemRows.map((item) => ({
      ...item,
      model_id: modelIds.get(item.model_code as string) ?? null,
    }));

    const itemBatchSize = 500;
    for (let i = 0; i < itemRowsWithModelId.length; i += itemBatchSize) {
      const batch = itemRowsWithModelId.slice(i, i + itemBatchSize);
      await supabase.from("pf_items").upsert(batch, {
        onConflict: "item_code",
        ignoreDuplicates: false,
      });
    }

    await supabase
      .from("pf_sync_log")
      .update({
        status: "success",
        models_count: modelRows.length,
        items_count: itemRows.length,
        categories_count: categoryRows.length,
        synced_at: new Date().toISOString(),
      })
      .eq("id", logId);

    await supabase
      .from("site_settings")
      .update({ value: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("key", "catalogue_last_synced");

    return new Response(
      JSON.stringify({
        success: true,
        models: modelRows.length,
        items: itemRows.length,
        categories: categoryRows.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
