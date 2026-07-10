require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const csv = require("csv-parser");
const { Readable } = require("stream");
const { mapRecordsWithAI } = require("./services/gemini");

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS so Next.js frontend can make API calls
app.use(cors());
app.use(express.json());

// Set up Multer memory storage for file uploads
const upload = multer({ storage: multer.memoryStorage() });

/**
 * Endpoint: POST /api/upload
 * Accepts CSV file, parses it, and returns headers and raw rows.
 */
app.post("/api/upload", upload.single("file"), (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No file uploaded. Please upload a valid CSV file." });
    }

    const records = [];
    const stream = Readable.from(file.buffer);

    stream
      .pipe(csv())
      .on("data", (data) => {
        // Trim headers and values
        const cleanRow = {};
        for (const [key, value] of Object.entries(data)) {
          cleanRow[key.trim()] = value ? value.trim() : "";
        }
        records.push(cleanRow);
      })
      .on("end", () => {
        const headers = records.length > 0 ? Object.keys(records[0]) : [];
        return res.json({
          filename: file.originalname,
          headers,
          records,
          totalRows: records.length
        });
      })
      .on("error", (error) => {
        console.error("CSV Parse Error:", error);
        return res.status(500).json({ error: "Failed to parse CSV file: " + error.message });
      });
  } catch (err) {
    console.error("Upload Error:", err);
    return res.status(500).json({ error: "Server upload error: " + err.message });
  }
});

/**
 * Endpoint: POST /api/extract-batch
 * Accepts a batch of raw records, runs Gemini AI mapping, and validates fields.
 */
app.post("/api/extract-batch", async (req, res) => {
  try {
    const { records } = req.body;
    if (!records || !Array.isArray(records)) {
      return res.status(400).json({ error: "Invalid payload. 'records' must be an array." });
    }

    if (records.length === 0) {
      return res.json({ success: [], skipped: [], totalImported: 0, totalSkipped: 0 });
    }

    // Call Gemini mapping service
    const mappedRecords = await mapRecordsWithAI(records);

    const success = [];
    const skipped = [];

    for (let i = 0; i < mappedRecords.length; i++) {
      const mapped = mappedRecords[i];
      const raw = records[i] || {};

      // Rule 7 Check: Must have either email OR mobile number
      const hasEmail = mapped.email && mapped.email.trim().length > 0;
      const hasMobile = mapped.mobile_without_country_code && mapped.mobile_without_country_code.toString().trim().length > 0;

      if (!hasEmail && !hasMobile) {
        skipped.push({
          raw,
          reason: "Skipped: Record has neither email nor mobile number"
        });
      } else {
        // Enforce valid JavaScript Date format for created_at (Rule 3)
        // If created_at is invalid or empty, set to current time
        let validDate = new Date();
        if (mapped.created_at) {
          const parsedDate = new Date(mapped.created_at);
          if (!isNaN(parsedDate.getTime())) {
            validDate = parsedDate;
          }
        }
        mapped.created_at = validDate.toISOString();

        success.push(mapped);
      }
    }

    return res.json({
      success,
      skipped,
      totalImported: success.length,
      totalSkipped: skipped.length
    });
  } catch (err) {
    console.error("Batch Extraction Error:", err);
    return res.status(500).json({ error: "Failed to map records: " + err.message });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", time: new Date() });
});

// Start the server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`GrowEasy Backend running on http://localhost:${PORT}`);
  });
}

module.exports = app;
