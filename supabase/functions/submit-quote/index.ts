import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface QuotePayload {
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service: string | null;
  message: string;
  product_lines: any[];
  required_by: string | null;
  delivery_terms_accepted: boolean;
}

function formatQuoteNumber(num: number): string {
  return `WP-Web:${String(num).padStart(5, "0")}`;
}

function formatRequiredByDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function isRushOrder(dateStr: string): boolean {
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  let workingDays = 0;
  const check = new Date(now);
  while (check < target) {
    check.setDate(check.getDate() + 1);
    const day = check.getDay();
    if (day !== 0 && day !== 6) workingDays++;
  }
  return workingDays < 10;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const payload: QuotePayload = await req.json();

    const { data: inserted, error: insertError } = await supabase
      .from("quote_requests")
      .insert({
        name: payload.name,
        email: payload.email,
        phone: payload.phone || null,
        company: payload.company || null,
        service: payload.service || null,
        message: payload.message,
        product_lines: payload.product_lines || [],
        required_by: payload.required_by || null,
        delivery_terms_accepted: payload.delivery_terms_accepted ?? false,
        status: "new",
      })
      .select("id, created_at")
      .maybeSingle();

    if (insertError) {
      console.error("Insert error:", insertError);
      return new Response(
        JSON.stringify({ error: insertError.message }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!inserted) {
      return new Response(
        JSON.stringify({ error: "Failed to create quote request" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const quoteId = inserted.id;
    const createdAt = inserted.created_at;

    let quoteNum = 0;
    const { data: seqData, error: seqError } = await supabase.rpc(
      "nextval_quote_number"
    );

    if (seqError || !seqData) {
      const { data: fallback } = await supabase
        .from("quote_requests")
        .select("quote_number")
        .not("quote_number", "is", null)
        .order("quote_number", { ascending: false })
        .limit(1)
        .maybeSingle();
      quoteNum = (fallback?.quote_number ?? 0) + 1;
    } else {
      quoteNum = Number(seqData);
    }

    await supabase
      .from("quote_requests")
      .update({ quote_number: quoteNum })
      .eq("id", quoteId);

    const quoteRef = formatQuoteNumber(quoteNum);

    const quote = {
      id: quoteId,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      company: payload.company,
      service: payload.service,
      message: payload.message,
      product_lines: payload.product_lines || [],
      required_by: payload.required_by,
      delivery_terms_accepted: payload.delivery_terms_accepted,
      created_at: createdAt,
      quote_number: quoteNum,
    };

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (resendApiKey) {
      try {
        const adminEmailHtml = generateAdminEmailHTML(quote, quoteRef);
        const customerEmailHtml = generateCustomerEmailHTML(quote, quoteRef);

        const isFastTrack =
          quote.required_by && isRushOrder(quote.required_by);
        const adminSubject = isFastTrack
          ? `FAST TRACK ${quoteRef} - Quote Request from ${quote.name}`
          : `${quoteRef} - New Quote Request from ${quote.name}`;
        const customerSubject = `${quoteRef} - Your Quote Request - Wizard Printers`;

        await Promise.all([
          fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${resendApiKey}`,
            },
            body: JSON.stringify({
              from: "Wizard Printers <quotes@wizardprinters.co.uk>",
              to: ["sales@wizardprinters.co.uk"],
              subject: adminSubject,
              html: adminEmailHtml,
            }),
          }),
          fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${resendApiKey}`,
            },
            body: JSON.stringify({
              from: "Wizard Printers <quotes@wizardprinters.co.uk>",
              to: [quote.email],
              subject: customerSubject,
              html: customerEmailHtml,
            }),
          }),
        ]);
      } catch (emailErr) {
        console.error("Email sending failed (non-fatal):", emailErr);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        id: quoteId,
        quote_number: quoteRef,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Submit quote error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function generateProductLinesHTML(quote: any): string {
  if (!quote.product_lines || quote.product_lines.length === 0) return "";
  return `
    <div style="margin-top: 30px;">
      <h2 style="color: #0f172a; font-size: 18px; margin-bottom: 15px;">Product Lines</h2>
      ${quote.product_lines
        .map(
          (line: any, index: number) => `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 15px;">
          <h3 style="color: #0f172a; font-size: 16px; margin-bottom: 10px;">Line ${index + 1}</h3>
          ${line.productName ? `<p style="margin: 5px 0;"><strong>Product:</strong> ${line.productName}</p>` : ""}
          ${line.productCode ? `<p style="margin: 5px 0;"><strong>Code:</strong> ${line.productCode}</p>` : ""}
          ${line.colour ? `<p style="margin: 5px 0;"><strong>Colour:</strong> ${line.colour}</p>` : ""}
          ${line.quantity ? `<p style="margin: 5px 0;"><strong>Quantity:</strong> ${line.quantity}</p>` : ""}
          ${line.size ? `<p style="margin: 5px 0;"><strong>Sizes:</strong> ${line.size}</p>` : ""}
          ${
            line.decorations && line.decorations.length > 0
              ? `
            <div style="margin-top: 15px;">
              <h4 style="color: #0f172a; font-size: 14px; margin-bottom: 8px;">Decorations</h4>
              ${line.decorations
                .map(
                  (dec: any, decIndex: number) => `
                <div style="background: white; border-left: 3px solid #0d9488; padding: 10px; margin-bottom: 8px;">
                  <p style="margin: 3px 0; font-weight: 600;">Decoration ${decIndex + 1}</p>
                  ${dec.type ? `<p style="margin: 3px 0;"><strong>Type:</strong> ${dec.type === "print" ? "Print" : dec.type === "embroidery" ? "Embroidery" : dec.type}</p>` : ""}
                  ${dec.variation ? `<p style="margin: 3px 0;"><strong>Position:</strong> ${dec.variation}</p>` : ""}
                  ${dec.position ? `<p style="margin: 3px 0;"><strong>Position:</strong> ${dec.position}</p>` : ""}
                  ${dec.colors ? `<p style="margin: 3px 0;"><strong>Colors:</strong> ${dec.colors}</p>` : ""}
                  ${
                    dec.artworkUrl
                      ? `
                    <p style="margin: 3px 0;"><strong>Artwork:</strong> ${dec.artworkName || "File uploaded"}${dec.artworkSize ? ` (${(dec.artworkSize / 1024).toFixed(1)} KB)` : ""}</p>
                    <p style="margin: 6px 0 3px 0;"><a href="${dec.artworkUrl}" style="display: inline-block; background: #0d9488; color: white; padding: 6px 14px; border-radius: 4px; text-decoration: none; font-size: 13px; font-weight: 600;">Download Artwork</a></p>
                  `
                      : ""
                  }
                </div>
              `
                )
                .join("")}
            </div>
          `
              : ""
          }
        </div>
      `
        )
        .join("")}
    </div>
  `;
}

function generateAdminEmailHTML(quote: any, quoteRef: string): string {
  const date = new Date(quote.created_at).toLocaleString("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
  });
  const productLinesHTML = generateProductLinesHTML(quote);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; background: #f1f5f9; margin: 0; padding: 20px;">
  <div style="max-width: 700px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">

    ${
      quote.required_by && isRushOrder(quote.required_by)
        ? `
    <div style="background: #dc2626; padding: 14px 30px; text-align: center;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="text-align: center;">
            <span style="color: white; font-size: 20px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;">FAST TRACK ORDER</span>
          </td>
        </tr>
        <tr>
          <td style="text-align: center; padding-top: 4px;">
            <span style="color: #fecaca; font-size: 13px;">Short lead time requested - requires office approval &amp; stock check</span>
          </td>
        </tr>
      </table>
    </div>
    `
        : ""
    }

    <div style="background: linear-gradient(135deg, #0d9488 0%, #0f766e 100%); padding: 30px; text-align: center;">
      <h1 style="color: white; margin: 0; font-size: 24px;">New Quote Request</h1>
      <p style="color: white; margin: 8px 0 0 0; font-size: 18px; font-weight: 700; letter-spacing: 0.5px;">${quoteRef}</p>
      <p style="color: #e0f2f1; margin: 5px 0 0 0; font-size: 14px;">${date}</p>
    </div>

    <div style="padding: 30px;">
      <h2 style="color: #0f172a; font-size: 18px; margin-bottom: 15px;">Customer Information</h2>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;"><strong>Name:</strong></td>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;">${quote.name}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;"><strong>Email:</strong></td>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;"><a href="mailto:${quote.email}" style="color: #0d9488; text-decoration: none;">${quote.email}</a></td>
        </tr>
        ${
          quote.phone
            ? `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;"><strong>Phone:</strong></td>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;"><a href="tel:${quote.phone}" style="color: #0d9488; text-decoration: none;">${quote.phone}</a></td>
        </tr>
        `
            : ""
        }
        ${
          quote.company
            ? `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;"><strong>Company:</strong></td>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;">${quote.company}</td>
        </tr>
        `
            : ""
        }
        ${
          quote.service
            ? `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;"><strong>Service:</strong></td>
          <td style="padding: 8px 0; border-bottom: 1px solid #e2e8f0;">${quote.service}</td>
        </tr>
        `
            : ""
        }
      </table>

      ${
        quote.required_by
          ? isRushOrder(quote.required_by)
            ? `
      <div style="background: #fef2f2; border: 2px solid #dc2626; border-radius: 8px; overflow: hidden; margin: 20px 0;">
        <div style="background: #dc2626; padding: 8px 15px;">
          <p style="margin: 0; color: white; font-weight: 700; font-size: 13px; letter-spacing: 1px; text-transform: uppercase;">FAST TRACK - Short Lead Time</p>
        </div>
        <div style="padding: 15px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 4px 0;"><strong style="color: #0f172a;">Required By:</strong></td>
              <td style="padding: 4px 0; color: #dc2626; font-weight: 700; font-size: 15px;">${formatRequiredByDate(quote.required_by)}</td>
            </tr>
            <tr>
              <td colspan="2" style="padding: 8px 0 4px 0; color: #991b1b; font-size: 13px;">This date is less than 10 working days away. Please check stock availability and confirm whether this lead time can be met.</td>
            </tr>
            <tr>
              <td colspan="2" style="padding: 4px 0; color: #64748b; font-size: 12px;">Customer acknowledged delivery terms: ${quote.delivery_terms_accepted ? "Yes" : "No"}</td>
            </tr>
          </table>
        </div>
      </div>
      `
            : `
      <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; padding: 15px; margin: 20px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td>
              <p style="margin: 0; font-weight: 600; color: #0f172a; font-size: 14px;">Required By: ${formatRequiredByDate(quote.required_by)}</p>
              <p style="margin: 4px 0 0 0; color: #475569; font-size: 13px;">Within standard 10-14 working day lead time.</p>
              <p style="margin: 4px 0 0 0; color: #64748b; font-size: 12px;">Delivery terms acknowledged: ${quote.delivery_terms_accepted ? "Yes" : "No"}</p>
            </td>
          </tr>
        </table>
      </div>
      `
          : ""
      }

      <div style="background: #f8fafc; border-left: 4px solid #0d9488; padding: 15px; margin: 20px 0; border-radius: 4px;">
        <h3 style="margin: 0 0 10px 0; color: #0f172a; font-size: 16px;">Message</h3>
        <p style="margin: 0; white-space: pre-wrap;">${quote.message}</p>
      </div>

      ${productLinesHTML}

      <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #e2e8f0; text-align: center;">
        <p style="color: #0f172a; font-size: 14px; font-weight: 700; margin: 5px 0;">Quote Ref: ${quoteRef}</p>
        <p style="color: #64748b; font-size: 12px; margin: 5px 0;">ID: ${quote.id}</p>
        <p style="color: #64748b; font-size: 12px; margin: 5px 0;">This is an automated notification from Wizard Printers</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}

function generateCustomerEmailHTML(quote: any, quoteRef: string): string {
  const date = new Date(quote.created_at).toLocaleString("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
  });
  const productLinesHTML = generateProductLinesHTML(quote);
  const firstName = quote.name.split(" ")[0];

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #334155; background: #f1f5f9; margin: 0; padding: 20px;">
  <div style="max-width: 700px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">

    <div style="background: linear-gradient(135deg, #0d9488 0%, #0f766e 100%); padding: 30px; text-align: center;">
      <img src="https://wizardprinters.co.uk/wizard-logo.png" alt="Wizard Printers" style="height: 60px; margin-bottom: 15px;" />
      <h1 style="color: white; margin: 0; font-size: 24px;">Thank You for Your Enquiry</h1>
      <p style="color: white; margin: 8px 0 0 0; font-size: 16px; font-weight: 600;">Your Reference: ${quoteRef}</p>
      <p style="color: #e0f2f1; margin: 5px 0 0 0; font-size: 14px;">${date}</p>
    </div>

    <div style="padding: 30px;">
      <p style="font-size: 16px; color: #0f172a; margin-bottom: 15px;">Dear ${firstName},</p>

      <p style="margin-bottom: 10px;">Thank you for getting in touch with Wizard Printers. We have received your quote request and our team is already reviewing the details.</p>

      <p style="margin-bottom: 10px;">Your quote reference number is <strong style="color: #0f766e; font-size: 15px;">${quoteRef}</strong>. Please quote this reference in any future correspondence regarding this enquiry.</p>

      <p style="margin-bottom: 10px;">We will be in touch soon with a quote, or we may reach out if we need any further information to provide you with the most accurate pricing.</p>

      <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; padding: 20px; margin: 25px 0;">
        <h3 style="margin: 0 0 5px 0; color: #0f766e; font-size: 15px;">What happens next?</h3>
        <ul style="margin: 10px 0 0 0; padding-left: 20px; color: #475569;">
          <li style="margin-bottom: 6px;">Our team will review your requirements</li>
          <li style="margin-bottom: 6px;">We may contact you if we need clarification on any details</li>
          <li style="margin-bottom: 6px;">You will receive a detailed quote, typically within 24 hours</li>
        </ul>
      </div>

      <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; margin-top: 25px;">
        <h2 style="color: #0f172a; font-size: 16px; margin-bottom: 12px;">Your Request Summary</h2>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
          <tr>
            <td style="padding: 6px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; width: 120px;">Reference:</td>
            <td style="padding: 6px 0; border-bottom: 1px solid #f1f5f9; font-weight: 700; color: #0f766e;">${quoteRef}</td>
          </tr>
          ${
            quote.service
              ? `
          <tr>
            <td style="padding: 6px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; width: 120px;">Service:</td>
            <td style="padding: 6px 0; border-bottom: 1px solid #f1f5f9;">${quote.service}</td>
          </tr>
          `
              : ""
          }
          <tr>
            <td style="padding: 6px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; width: 120px;">Message:</td>
            <td style="padding: 6px 0; border-bottom: 1px solid #f1f5f9; white-space: pre-wrap;">${quote.message}</td>
          </tr>
          ${
            quote.required_by
              ? `
          <tr>
            <td style="padding: 6px 0; border-bottom: 1px solid #f1f5f9; color: #64748b; width: 120px;">Required By:</td>
            <td style="padding: 6px 0; border-bottom: 1px solid #f1f5f9; font-weight: 600;">${formatRequiredByDate(quote.required_by)}${isRushOrder(quote.required_by) ? " (Rush Order - subject to confirmation)" : ""}</td>
          </tr>
          `
              : ""
          }
        </table>

        ${productLinesHTML}
      </div>

      <div style="margin-top: 25px; padding: 18px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px;">
        <p style="margin: 0 0 8px 0; color: #92400e; font-weight: 600; font-size: 14px;">Artwork Files</p>
        <p style="margin: 0; color: #78350f; font-size: 13px;">If you have additional artwork or logos to support your quote, please forward them to <a href="mailto:sales@wizardprinters.co.uk" style="color: #0d9488; font-weight: 600; text-decoration: none;">sales@wizardprinters.co.uk</a> quoting <strong>${quoteRef}</strong>. Recommended formats: <strong>EPS, AI, SVG, PNG</strong> or <strong>PDF</strong>.</p>
      </div>

      <div style="margin-top: 25px; padding: 20px; background: #f8fafc; border-radius: 8px; text-align: center;">
        <p style="margin: 0 0 5px 0; color: #0f172a; font-weight: 600;">Need to get in touch sooner?</p>
        <p style="margin: 0; color: #475569;">Call us on <a href="tel:01452238017" style="color: #0d9488; text-decoration: none; font-weight: 600;">01452 238017</a> or email <a href="mailto:sales@wizardprinters.co.uk" style="color: #0d9488; text-decoration: none; font-weight: 600;">sales@wizardprinters.co.uk</a></p>
      </div>

      <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #e2e8f0; text-align: center;">
        <p style="color: #0f172a; font-size: 13px; font-weight: 600; margin: 5px 0;">Your Reference: ${quoteRef}</p>
        <p style="color: #64748b; font-size: 12px; margin: 5px 0;">Wizard Printers | Professional Print & Embroidery</p>
        <p style="color: #94a3b8; font-size: 11px; margin: 10px 0 0 0;">This is an automated confirmation of your quote request. Please do not reply to this email.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}
