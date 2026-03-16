import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface CSVRow {
  [key: string]: string;
}

function parseCSV(csvText: string): CSVRow[] {
  const lines = csvText.trim().split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0]
    .split(",")
    .map((h) => h.trim().replace(/^"|"$/g, ""));
  const rows: CSVRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;

    for (const char of lines[i]) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());

    if (values.length === headers.length) {
      const row: CSVRow = {};
      for (let j = 0; j < headers.length; j++) {
        row[headers[j]] = values[j].replace(/^"|"$/g, "");
      }
      rows.push(row);
    }
  }

  return rows;
}

function parseBooleanField(value: string): boolean {
  const v = value.trim().toUpperCase();
  return v === "TRUE" || v === "YES" || v === "1";
}

function parseNumericField(value: string): number {
  const cleaned = value.replace(/[^0-9.-]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function parseIntField(value: string): number {
  const cleaned = value.replace(/[^0-9-]/g, "");
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? 0 : num;
}

function getCSVField(row: CSVRow, ...candidates: string[]): string {
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== "") {
      return row[key];
    }
  }
  return "";
}

async function extractZipFile(zipData: Uint8Array): Promise<string> {
  const tempZipPath = `/tmp/pencarrie-${Date.now()}.zip`;
  const tempExtractPath = `/tmp/pencarrie-extract-${Date.now()}`;

  try {
    await Deno.writeFile(tempZipPath, zipData);
    await Deno.mkdir(tempExtractPath, { recursive: true });

    const unzipProcess = new Deno.Command("unzip", {
      args: ["-o", tempZipPath, "-d", tempExtractPath],
      stdout: "piped",
      stderr: "piped",
    });

    const { code, stderr } = await unzipProcess.output();

    if (code !== 0) {
      const errorString = new TextDecoder().decode(stderr);
      throw new Error(`Failed to extract ZIP: ${errorString}`);
    }

    const files: string[] = [];
    for await (const entry of Deno.readDir(tempExtractPath)) {
      if (entry.isFile && entry.name.endsWith(".csv")) {
        files.push(entry.name);
      }
    }

    if (files.length === 0) {
      throw new Error("No CSV file found in ZIP archive");
    }

    const csvData = await Deno.readTextFile(
      `${tempExtractPath}/${files[0]}`
    );

    await Deno.remove(tempZipPath).catch(() => {});
    await Deno.remove(tempExtractPath, { recursive: true }).catch(() => {});

    return csvData;
  } catch (err) {
    await Deno.remove(tempZipPath).catch(() => {});
    await Deno.remove(tempExtractPath, { recursive: true }).catch(() => {});
    throw err;
  }
}

async function fetchPenCarrieData(
  apiEndpoint: string,
  customerCode: string,
  token: string
): Promise<string> {
  const gatewayUrl = `${apiEndpoint}/pcgetstockcsv`;

  const response = await fetch(gatewayUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "text/csv, application/zip, application/octet-stream, */*",
    },
    body: JSON.stringify({
      customer_code: customerCode,
    }),
  });

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    let errorDetail = `HTTP ${response.status} ${response.statusText}`;

    try {
      if (contentType.includes("json")) {
        const errBody = await response.json();
        errorDetail += ` - ${JSON.stringify(errBody)}`;
      } else {
        const errText = await response.text();
        if (errText.length < 500) {
          errorDetail += ` - ${errText}`;
        }
      }
    } catch {
      // ignore parse errors
    }

    throw new Error(`PenCarrie API error: ${errorDetail}`);
  }

  const contentType = response.headers.get("content-type") || "";

  if (
    contentType.includes("zip") ||
    contentType.includes("octet-stream")
  ) {
    const zipData = new Uint8Array(await response.arrayBuffer());
    return await extractZipFile(zipData);
  }

  return await response.text();
}

function errorResponse(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function updateSyncLog(
  supabase: ReturnType<typeof createClient>,
  logId: string,
  updates: Record<string, unknown>
) {
  await supabase
    .from("pencarrie_sync_log")
    .update(updates)
    .eq("id", logId);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return errorResponse("Unauthorized", 401);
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
      return errorResponse("Unauthorized", 401);
    }

    const { data: adminProfile } = await supabase
      .from("admin_profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (!adminProfile) {
      return errorResponse("Admin access required", 403);
    }

    const pencarrieToken = Deno.env.get("PENCARRIE_API_TOKEN");
    if (!pencarrieToken) {
      return errorResponse("PENCARRIE_API_TOKEN not configured", 500);
    }

    const { data: pencarrieConfig } = await supabase
      .from("pencarrie_config")
      .select("id, api_endpoint, customer_code, environment")
      .maybeSingle();

    if (!pencarrieConfig) {
      return errorResponse("PenCarrie configuration not found", 500);
    }

    const apiEndpoint =
      pencarrieConfig.environment === "sandbox"
        ? "https://sandbox.pencarrie.com/gateway"
        : "https://pencarrie.com/gateway";

    const { data: logEntry, error: logErr } = await supabase
      .from("pencarrie_sync_log")
      .insert({
        sync_type: "product_data",
        status: "in_progress",
        sync_started_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (logErr) {
      return errorResponse(
        `Failed to create sync log: ${logErr.message}`,
        500
      );
    }

    const logId = logEntry.id;

    let csvData: string;
    try {
      csvData = await fetchPenCarrieData(
        apiEndpoint,
        pencarrieConfig.customer_code || "WIZD",
        pencarrieToken
      );

      await updateSyncLog(supabase, logId, {
        api_response: `Received ${csvData.length} characters of CSV data. First 500 chars: ${csvData.substring(0, 500)}`,
      });
    } catch (fetchErr) {
      const msg =
        fetchErr instanceof Error ? fetchErr.message : "API fetch failed";
      await updateSyncLog(supabase, logId, {
        status: "error",
        error_message: msg,
        sync_completed_at: new Date().toISOString(),
      });
      return errorResponse(msg, 502);
    }

    const rows = parseCSV(csvData);

    if (rows.length === 0) {
      const headerSample = csvData.substring(0, 300);
      await updateSyncLog(supabase, logId, {
        status: "error",
        error_message: `No valid rows in CSV. Headers found: ${headerSample}`,
        sync_completed_at: new Date().toISOString(),
      });
      return errorResponse(
        `No valid rows found in CSV data. Raw data starts with: ${headerSample}`,
        422
      );
    }

    const firstRowKeys = Object.keys(rows[0]);
    await updateSyncLog(supabase, logId, {
      api_response: `Parsed ${rows.length} rows. CSV columns: ${firstRowKeys.join(", ")}`,
    });

    const productMap = new Map<string, Record<string, unknown>>();
    const colorMap = new Map<string, Record<string, unknown>>();
    const stockMap = new Map<string, Record<string, unknown>>();

    for (const row of rows) {
      const styleCode = getCSVField(row, "Style Code", "StyleCode", "style_code", "Product Code", "ProductCode");
      const colorCode = getCSVField(row, "Colourway Code", "ColourwayCode", "Color Code", "ColorCode", "Colour Code", "ColourCode");
      const sku = getCSVField(row, "SKU", "Sku", "sku", "Item Code", "ItemCode");

      if (!styleCode) continue;

      if (!productMap.has(styleCode)) {
        productMap.set(styleCode, {
          style_code: styleCode,
          product_name: getCSVField(row, "Title", "Product Name", "ProductName", "Name", "Description"),
          title: getCSVField(row, "Title", "Product Name", "Name"),
          body: getCSVField(row, "Body", "Long Description", "LongDescription"),
          brand: getCSVField(row, "Brand", "brand"),
          description: getCSVField(row, "Body", "Description", "Long Description"),
          gender: getCSVField(row, "Gender", "gender"),
          type: getCSVField(row, "Type", "Product Type", "ProductType"),
          suggested_categories: getCSVField(row, "Suggested Categories", "SuggestedCategories", "Categories"),
          suggested_collections: getCSVField(row, "Suggested Collections", "SuggestedCollections", "Collections"),
          attributes: getCSVField(row, "Attributes", "attributes"),
          certifications: getCSVField(row, "Certifications", "certifications"),
          features: getCSVField(row, "Features", "features"),
          supplier_code: getCSVField(row, "Supplier Code", "SupplierCode"),
          commodity_code: getCSVField(row, "Commodity Code", "CommodityCode"),
          grouped_products: getCSVField(row, "Grouped Products", "GroupedProducts"),
          similar_products: getCSVField(row, "Similar Products", "SimilarProducts"),
          related_products: getCSVField(row, "Related Products", "RelatedProducts"),
          country_of_origin: getCSVField(row, "Country of Origin", "CountryOfOrigin"),
          special_order: parseBooleanField(getCSVField(row, "Special Order", "SpecialOrder")),
          updated_at: new Date().toISOString(),
        });
      }

      if (colorCode && !colorMap.has(`${styleCode}_${colorCode}`)) {
        colorMap.set(`${styleCode}_${colorCode}`, {
          style_code: styleCode,
          color_code: colorCode,
          color_name: getCSVField(row, "Colourway Name", "ColourwayName", "Color Name", "ColorName", "Colour Name"),
          color_group: getCSVField(row, "Colour Group", "ColourGroup", "Color Group"),
          material: getCSVField(row, "Material", "material"),
          weight: getCSVField(row, "Weight", "weight"),
          rgb: getCSVField(row, "RGB", "rgb"),
          cmyk: getCSVField(row, "CMYK", "cmyk"),
          pantone: getCSVField(row, "Pantone", "pantone"),
          model_image: getCSVField(row, "Model Image", "ModelImage"),
          front_image: getCSVField(row, "Front Image", "FrontImage"),
          back_image: getCSVField(row, "Back Image", "BackImage"),
          side_image: getCSVField(row, "Side Image", "SideImage"),
          detail_image: getCSVField(row, "Detail Image", "DetailImage"),
          color_hex: getCSVField(row, "RGB", "Hex", "HexColor"),
          updated_at: new Date().toISOString(),
        });
      }

      if (sku) {
        stockMap.set(sku, {
          sku,
          style_code: styleCode,
          color_code: colorCode,
          size_code: getCSVField(row, "Size", "SizeCode", "Size Code"),
          fts_stock: parseIntField(getCSVField(row, "FTS Stock", "FTSStock", "FTS", "Stock", "Available")),
          supplier_stock: parseIntField(getCSVField(row, "Supplier Stock", "SupplierStock", "Factory Stock")),
          single_price: parseNumericField(getCSVField(row, "Single Price", "SinglePrice", "Single Net Price", "Single List Price")),
          pack_price: parseNumericField(getCSVField(row, "Pack Price", "PackPrice", "Pack Net Price", "Pack List Price")),
          carton_price: parseNumericField(getCSVField(row, "Carton Price", "CartonPrice", "Carton Net Price", "Carton List Price")),
          single_list_price: parseNumericField(getCSVField(row, "Single List Price", "SingleListPrice")),
          pack_quantity: parseIntField(getCSVField(row, "Pack Quantity", "PackQuantity", "Pack Qty")),
          pack_list_price: parseNumericField(getCSVField(row, "Pack List Price", "PackListPrice")),
          carton_quantity: parseIntField(getCSVField(row, "Carton Quantity", "CartonQuantity", "Carton Qty")),
          carton_list_price: parseNumericField(getCSVField(row, "Carton List Price", "CartonListPrice")),
          grams: parseIntField(getCSVField(row, "Grams", "Weight (g)", "WeightGrams")),
          vat_rate: parseIntField(getCSVField(row, "VAT Rate", "VATRate", "VAT") || "20"),
          clearance: parseBooleanField(getCSVField(row, "Clearance", "clearance")),
          discontinued: parseBooleanField(getCSVField(row, "Discontinued", "discontinued")),
          new: parseBooleanField(getCSVField(row, "New", "new", "IsNew")),
          status_code: getCSVField(row, "Status", "Status Code", "StatusCode"),
          size_conversions: getCSVField(row, "Size Conversions", "SizeConversions"),
          last_updated: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    }

    const productRows = Array.from(productMap.values());
    const colorRows = Array.from(colorMap.values());
    const stockRows = Array.from(stockMap.values());

    const batchSize = 500;
    let upsertErrors: string[] = [];

    for (let i = 0; i < productRows.length; i += batchSize) {
      const batch = productRows.slice(i, i + batchSize);
      const { error } = await supabase.from("pencarrie_products").upsert(batch, {
        onConflict: "style_code",
        ignoreDuplicates: false,
      });
      if (error) upsertErrors.push(`Products batch ${i}: ${error.message}`);
    }

    const productIds = new Map<string, string>();
    const allStyleCodes = productRows.map((p) => p.style_code as string);
    for (let i = 0; i < allStyleCodes.length; i += 500) {
      const batch = allStyleCodes.slice(i, i + 500);
      const { data: existingProducts } = await supabase
        .from("pencarrie_products")
        .select("id, style_code")
        .in("style_code", batch);
      if (existingProducts) {
        for (const p of existingProducts) {
          productIds.set(p.style_code, p.id);
        }
      }
    }

    const colorRowsWithProductId = colorRows.map((color) => ({
      ...color,
      product_id: productIds.get(color.style_code as string) ?? null,
    }));

    for (let i = 0; i < colorRowsWithProductId.length; i += batchSize) {
      const batch = colorRowsWithProductId.slice(i, i + batchSize);
      const { error } = await supabase.from("pencarrie_colors").upsert(batch, {
        onConflict: "style_code,color_code",
        ignoreDuplicates: false,
      });
      if (error) upsertErrors.push(`Colors batch ${i}: ${error.message}`);
    }

    const colorIds = new Map<string, string>();
    for (const color of colorRows) {
      const { data: existingColor } = await supabase
        .from("pencarrie_colors")
        .select("id")
        .eq("style_code", color.style_code as string)
        .eq("color_code", color.color_code as string)
        .maybeSingle();

      if (existingColor) {
        colorIds.set(
          `${color.style_code}_${color.color_code}`,
          existingColor.id
        );
      }
    }

    const stockRowsWithColorId = stockRows.map((stock) => ({
      ...stock,
      color_id:
        colorIds.get(`${stock.style_code}_${stock.color_code}`) ?? null,
    }));

    for (let i = 0; i < stockRowsWithColorId.length; i += batchSize) {
      const batch = stockRowsWithColorId.slice(i, i + batchSize);
      const { error } = await supabase.from("pencarrie_stock").upsert(batch, {
        onConflict: "sku",
        ignoreDuplicates: false,
      });
      if (error) upsertErrors.push(`Stock batch ${i}: ${error.message}`);
    }

    const duration = Date.now() - startTime;

    const syncStatus = upsertErrors.length > 0 ? "partial" : "success";

    await updateSyncLog(supabase, logId, {
      status: syncStatus,
      products_synced: productRows.length,
      colors_synced: colorRows.length,
      skus_synced: stockRows.length,
      sync_duration_ms: duration,
      error_message: upsertErrors.length > 0 ? upsertErrors.join("; ") : null,
      sync_completed_at: new Date().toISOString(),
    });

    if (pencarrieConfig.id) {
      await supabase
        .from("pencarrie_config")
        .update({
          last_sync_at: new Date().toISOString(),
          last_sync_status: syncStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", pencarrieConfig.id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        products: productRows.length,
        colors: colorRows.length,
        skus: stockRows.length,
        duration_ms: duration,
        csv_columns: firstRowKeys,
        warnings: upsertErrors.length > 0 ? upsertErrors : undefined,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = err instanceof Error
      ? `${err.message}\n${err.stack}`
      : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
