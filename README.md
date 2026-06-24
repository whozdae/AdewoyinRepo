# AI Auto Body Intake — Backend Prototype

A lightweight Node.js/Express backend that turns an inbound customer intake
(contact details + photos of vehicle damage) into a structured, AI-generated
preliminary repair estimate, and logs every lead to a centralized Google Sheets
dashboard.

```
POST /api/webhook
   │
   ├─ 1. Validate payload
   ├─ 2. Fetch image_urls  → base64 inlineData blocks
   ├─ 3. Gemini 2.5 Flash  → strict JSON damage report (responseSchema)
   └─ 4. googleapis        → append lead as a new row in the dashboard
```

## Project layout

```
src/
  index.js            Express app + bootstrap
  config.js           Validated environment configuration
  routes/webhook.js   POST /api/webhook handler + payload validation
  services/
    images.js         Fetch image URLs → Gemini inlineData blocks
    gemini.js         Gemini call with enforced responseSchema
    sheets.js         Append validated lead to Google Sheets
scripts/
  test-webhook.sh     Mock cURL test for local development
```

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment** — copy the example and fill in your values:

   ```bash
   cp .env.example .env
   ```

   | Variable | Purpose |
   | --- | --- |
   | `GEMINI_API_KEY` | Google Gen AI API key ([AI Studio](https://aistudio.google.com/apikey)). |
   | `GEMINI_MODEL` | Optional. Defaults to `gemini-2.5-flash`. |
   | `GOOGLE_SHEETS_ID` | Spreadsheet ID from the sheet URL. |
   | `GOOGLE_SHEETS_TAB` | Optional. Tab name to append to (default `Leads`). |
   | `GOOGLE_APPLICATION_CREDENTIALS` | Path to a service-account JSON key file. |
   | `GOOGLE_SERVICE_ACCOUNT_JSON` | Alternatively, inline the service-account JSON (wins over the file path). |

3. **Google Sheets access** — create a [service account](https://cloud.google.com/iam/docs/service-accounts-create),
   download its JSON key, and **share the target spreadsheet with the service
   account's email** (Editor access). Add a header row to the `Leads` tab:

   ```
   Timestamp | Customer Name | Phone Number | Vehicle Info | Identified Damage | Structural Concerns | Estimated Labor Hours | Preliminary Cost Range | Disclaimer | Image URLs
   ```

## Run

```bash
npm start      # production
npm run dev    # auto-reload on changes (Node >= 18)
```

Server boots on `http://localhost:3000` (override with `PORT`).

## Test

With the server running:

```bash
./scripts/test-webhook.sh
```

Or directly:

```bash
curl -X POST http://localhost:3000/api/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "customer_name": "Jane Doe",
    "phone_number": "+1-555-0142",
    "vehicle_info": "2019 Honda Civic LX",
    "image_urls": ["https://example.com/damage1.jpg"]
  }'
```

### Example response

```json
{
  "status": "ok",
  "logged_to_sheet": true,
  "customer": {
    "customer_name": "Jane Doe",
    "phone_number": "+1-555-0142",
    "vehicle_info": "2019 Honda Civic LX"
  },
  "report": {
    "identified_damage": "Front bumper cracked, left headlight assembly shattered...",
    "structural_concerns": "Possible deformation of the front crash bar; frame inspection advised.",
    "estimated_labor_hours": "6-9 hours",
    "preliminary_cost_range": "$1,200-$1,800",
    "disclaimer": "This is a non-binding, AI-generated preliminary estimate. An in-person inspection is required for a final quote."
  }
}
```

## Notes

- The webhook returns the Gemini report even if writing to Sheets fails; the
  `logged_to_sheet` flag reflects whether the row was persisted.
- Images are fetched server-side and sent inline (base64) to Gemini — no image
  bytes are stored.
