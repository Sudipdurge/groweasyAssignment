# GrowEasy AI-Powered CSV Importer

An AI-powered CSV lead importer built for the GrowEasy Software Developer assignment. This project lets users upload any CSV file format, parses the file, previews the raw rows, and uses Gemini AI to map, clean, and structure the leads into the GrowEasy CRM schema in batches.

---

## Architecture Overview

1. **Frontend (Next.js)**
   - Drag & drop CSV file picker.
   - Interactive, scrollable table preview of the raw CSV headers and data rows.
   - Increment batch progress visualizer (loads and shows processing state in batches).
   - Summary statistics (Total Imported vs. Skipped).
   - Display tables showing successfully imported CRM records and any skipped invalid records (with explanations).
   - Dark/Light mode theme toggle.

2. **Backend (Node.js & Express)**
   - Multer memory storage handles upload files in memory (stateless).
   - Parsed using standard stream-based CSV parsing.
   - Gemini 1.5 Flash mapping service utilizing **Structured JSON Outputs** to ensure exact adherence to the CRM schema properties.
   - Custom post-processing checks that skip records if they contain neither email nor mobile number (Rule 7).
   - Jest integration test suite for validation and skipping rules.

---

## Setup & Running Guide (Step-by-Step)

Follow these simple steps to run the application on your computer:

### Step 1: Clone or open the workspace folder
The codebase is located in:
`C:\Users\sudip\.gemini\antigravity\scratch\groweasy-csv-importer`

### Step 2: Configure your Gemini API Key
The backend maps CSV headers to CRM fields using Google's Gemini API.
1. Create a file named `.env` in the `backend` directory:
   `C:\Users\sudip\.gemini\antigravity\scratch\groweasy-csv-importer\backend\.env`
2. Add your Google Gemini API key to it:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   PORT=5000
   ```
*(Note: If you do not have an API key, the backend will automatically run in a fallback **Mock Mode** using local heuristics to test the flow without errors).*

### Step 3: Run the Backend API Server
1. Open a terminal windows and navigate to the backend directory:
   ```powershell
   cd C:\Users\sudip\.gemini\antigravity\scratch\groweasy-csv-importer\backend
   ```
2. Start the Express server:
   ```powershell
   npm run dev
   ```
3. You should see: `GrowEasy Backend running on http://localhost:5000`.

### Step 4: Run the Frontend Application
1. Open a **second** terminal window and navigate to the frontend directory:
   ```powershell
   cd C:\Users\sudip\.gemini\antigravity\scratch\groweasy-csv-importer\frontend
   ```
2. Run development server:
   ```powershell
   npm run dev
   ```
3. Open your browser and navigate to:
   `http://localhost:3000`

### Step 5: Test the CSV Importer
1. Click **Import Leads via CSV** in the GrowEasy portal dashboard.
2. Click **Download Sample CSV Template** inside the modal. This will download a test template file `groweasy_sample_leads.csv` loaded with standard headers, some mixed headers, and an invalid lead (no contact details).
3. Drag and drop the downloaded file into the upload zone (or click to browse).
4. Review the raw preview of your data columns.
5. Click **Confirm Import**.
6. Watch the batch progress bar process your leads batch-by-batch.
7. View your results! The interface shows the final stats:
   - **Successfully Imported**: Mapped to standard CRM format.
   - **Skipped Leads**: Details and reasons why certain records were filtered out.

---

## Running Unit Tests
To verify the skipping logic and server API routes, run:
```powershell
cd C:\Users\sudip\.gemini\antigravity\scratch\groweasy-csv-importer\backend
npm test
```
