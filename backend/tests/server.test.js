const request = require("supertest");
const app = require("../server");

// Mock the Gemini service
jest.mock("../services/gemini", () => ({
  mapRecordsWithAI: jest.fn().mockImplementation((records) => {
    // Return direct mocked mappings matching the structure
    return Promise.resolve(
      records.map((r) => ({
        created_at: r.date || r.created_at || "2026-07-10T12:00:00Z",
        name: r.name || r.Full_Name || "",
        email: r.email || r.Email_Address || "",
        country_code: r.country_code || "",
        mobile_without_country_code: r.mobile || r.Phone_Number || "",
        company: r.company || "",
        city: r.city || "",
        state: r.state || "",
        country: r.country || "",
        lead_owner: r.lead_owner || "Test Admin",
        crm_status: r.status || "GOOD_LEAD_FOLLOW_UP",
        crm_note: r.note || "",
        data_source: r.source || "leads_on_demand",
        possession_time: r.possession_time || "",
        description: r.description || ""
      }))
    );
  })
}));

describe("GrowEasy CSV Importer API tests", () => {
  it("should return health status", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty("status", "healthy");
  });

  it("should process batches and separate valid and invalid records", async () => {
    const payload = {
      records: [
        // Valid (has both)
        { name: "John Doe", email: "john@example.com", mobile: "9876543210" },
        // Valid (only email)
        { name: "Sarah Smith", email: "sarah@example.com" },
        // Valid (only mobile)
        { name: "Rajesh Patel", mobile: "9112121212" },
        // Invalid (neither email nor mobile)
        { name: "No Contact Lead", company: "Company Inc." }
      ]
    };

    const res = await request(app)
      .post("/api/extract-batch")
      .send(payload);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toHaveLength(3);
    expect(res.body.skipped).toHaveLength(1);

    // Verify skipped record details
    expect(res.body.skipped[0].raw.name).toBe("No Contact Lead");
    expect(res.body.skipped[0].reason).toContain("neither email nor mobile number");

    // Verify success records contain name and correct format
    expect(res.body.success[0].name).toBe("John Doe");
    expect(res.body.success[1].email).toBe("sarah@example.com");
    expect(res.body.success[2].mobile_without_country_code).toBe("9112121212");
  });
});
