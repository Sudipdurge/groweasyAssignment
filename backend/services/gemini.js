const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize Gemini API client
const apiKey = process.env.GEMINI_API_KEY;

function getGeminiClient() {
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY is not set. AI extraction will run in mock mode.");
    return null;
  }
  return new GoogleGenerativeAI(apiKey);
}

/**
 * Maps a batch of raw records to the GrowEasy CRM schema using Gemini 1.5 Flash.
 * @param {Array<Object>} rawRecords - Array of raw rows from CSV.
 * @returns {Promise<Array<Object>>} - Mapped CRM records.
 */
async function mapRecordsWithAI(rawRecords) {
  const aiClient = getGeminiClient();

  if (!aiClient) {
    // Return mock mappings for testing when API key is missing
    return mockMapRecords(rawRecords);
  }

  const model = aiClient.getGenerativeModel({
    model: "gemini-1.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          mapped_records: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                created_at: { type: "STRING", description: "Date format convertible via new Date(created_at). If not found, leave blank." },
                name: { type: "STRING", description: "Full name of the lead" },
                email: { type: "STRING", description: "Primary email. If multiple, use the first email here." },
                country_code: { type: "STRING", description: "Country code (e.g. +91, +1) if available." },
                mobile_without_country_code: { type: "STRING", description: "Mobile number. If multiple, use the first mobile here (without country code if possible)." },
                company: { type: "STRING", description: "Company name" },
                city: { type: "STRING" },
                state: { type: "STRING" },
                country: { type: "STRING" },
                lead_owner: { type: "STRING" },
                crm_status: { 
                  type: "STRING", 
                  description: "Lead status. MUST be one of: GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE. If none matches, leave blank."
                },
                crm_note: { 
                  type: "STRING", 
                  description: "Collated notes. Must append: (1) extra comments/remarks, (2) additional email addresses (e.g. second, third), (3) additional phone numbers, (4) any other details that don't fit elsewhere." 
                },
                data_source: { 
                  type: "STRING", 
                  description: "Source. MUST be one of: leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots. If none matches confidently, leave blank."
                },
                possession_time: { type: "STRING", description: "Property possession time" },
                description: { type: "STRING", description: "Additional description" }
              }
            }
          }
        },
        required: ["mapped_records"]
      }
    }
  });

  const prompt = `
You are an expert CRM data mapping assistant.
Your task is to analyze the following batch of raw CSV rows and map them into the GrowEasy CRM schema.

Input raw records:
${JSON.stringify(rawRecords, null, 2)}

Instructions for Mapping:
1. Identify names, emails, phones, locations, company details, etc. and map them to their corresponding CRM fields.
2. For "created_at": Map the lead creation date/time. Ensure it is a valid date string that JS new Date() can parse.
3. For "crm_status": Select ONLY from [GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE]. If you cannot match, leave it empty.
4. For "data_source": Select ONLY from [leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots]. If none match confidently, leave it empty.
5. If multiple emails exist in a record: Use the first email for "email", and append the rest into "crm_note".
6. If multiple phone numbers exist in a record: Use the first phone number for "mobile_without_country_code", and append the rest into "crm_note".
7. For "crm_note": Collate any notes, extra phone numbers, extra email addresses, remarks, or other fields that do not fit in any specific column. Ensure there are no unescaped newlines in this string to maintain CSV compatibility.

Return a JSON object containing the mapped records matching the exact order of the input records.
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsedResult = JSON.parse(text);
    return parsedResult.mapped_records || [];
  } catch (error) {
    console.error("Gemini API execution error: ", error);
    throw error;
  }
}

/**
 * Fallback local mapper to use when API key is missing (for local testing).
 */
function mockMapRecords(rawRecords) {
  return rawRecords.map((raw) => {
    // Find keys matching common fields
    const keys = Object.keys(raw);
    const getVal = (patterns) => {
      const match = keys.find(k => patterns.some(p => k.toLowerCase().includes(p)));
      return match ? raw[match] : "";
    };

    const name = getVal(["name", "lead", "contact", "person", "first"]);
    const email = getVal(["email", "mail"]);
    const phone = getVal(["phone", "mobile", "contact", "number", "tel"]);
    const company = getVal(["company", "org", "firm"]);
    const city = getVal(["city", "town"]);
    const state = getVal(["state", "region"]);
    const country = getVal(["country", "nation"]);
    const date = getVal(["date", "time", "created"]);
    const status = getVal(["status", "stage"]);
    const source = getVal(["source", "lead_source"]);
    const desc = getVal(["description", "desc", "about", "note", "remark"]);

    // Simple mappings for demo/fallback
    let crmStatus = "";
    if (status) {
      const statusLower = status.toLowerCase();
      if (statusLower.includes("good") || statusLower.includes("follow")) crmStatus = "GOOD_LEAD_FOLLOW_UP";
      else if (statusLower.includes("connect") || statusLower.includes("not")) crmStatus = "DID_NOT_CONNECT";
      else if (statusLower.includes("bad") || statusLower.includes("junk")) crmStatus = "BAD_LEAD";
      else if (statusLower.includes("done") || statusLower.includes("sale") || statusLower.includes("close")) crmStatus = "SALE_DONE";
    }

    let crmSource = "";
    if (source) {
      const srcLower = source.toLowerCase();
      if (srcLower.includes("demand")) crmSource = "leads_on_demand";
      else if (srcLower.includes("meridian")) crmSource = "meridian_tower";
      else if (srcLower.includes("eden")) crmSource = "eden_park";
      else if (srcLower.includes("varah")) crmSource = "varah_swamy";
      else if (srcLower.includes("sarjapur")) crmSource = "sarjapur_plots";
    }

    return {
      created_at: date ? new Date(date).toISOString() : new Date().toISOString(),
      name: name || "",
      email: email || "",
      country_code: phone ? (phone.startsWith("+") ? phone.slice(0, 3) : "") : "",
      mobile_without_country_code: phone ? (phone.startsWith("+") ? phone.slice(3) : phone) : "",
      company: company || "",
      city: city || "",
      state: state || "",
      country: country || "",
      lead_owner: raw.lead_owner || "System Importer",
      crm_status: crmStatus,
      crm_note: desc || "",
      data_source: crmSource,
      possession_time: raw.possession_time || "",
      description: desc || ""
    };
  });
}

module.exports = {
  mapRecordsWithAI
};
