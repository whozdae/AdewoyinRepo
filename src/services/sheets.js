import { google } from 'googleapis';
import { config } from '../config.js';

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

// Column order for the centralized leads dashboard. Keep in sync with the
// header row documented in the README.
const HEADERS = [
  'Timestamp',
  'Customer Name',
  'Phone Number',
  'Vehicle Info',
  'Identified Damage',
  'Structural Concerns',
  'Estimated Labor Hours',
  'Preliminary Cost Range',
  'Disclaimer',
  'Image URLs',
];

let sheetsClientPromise = null;

/**
 * Build (once) an authenticated Google Sheets client using a service account.
 * Accepts either inline JSON credentials or a key file path.
 */
function getSheetsClient() {
  if (sheetsClientPromise) return sheetsClientPromise;

  const authOptions = { scopes: SCOPES };
  if (config.sheets.serviceAccountJson) {
    authOptions.credentials = JSON.parse(config.sheets.serviceAccountJson);
  } else if (config.sheets.keyFile) {
    authOptions.keyFile = config.sheets.keyFile;
  } else {
    throw new Error(
      'No Google credentials configured. Set GOOGLE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS.'
    );
  }

  const auth = new google.auth.GoogleAuth(authOptions);
  sheetsClientPromise = auth
    .getClient()
    .then((authClient) => google.sheets({ version: 'v4', auth: authClient }));

  return sheetsClientPromise;
}

/**
 * Append a single lead as a new row to the dashboard.
 *
 * @param {object} params
 * @param {string} params.customer_name
 * @param {string} params.phone_number
 * @param {string} params.vehicle_info
 * @param {string[]} params.image_urls
 * @param {object} params.report - The validated Gemini damage report.
 */
export async function appendLeadRow({
  customer_name,
  phone_number,
  vehicle_info,
  image_urls,
  report,
}) {
  const sheets = await getSheetsClient();

  const row = [
    new Date().toISOString(),
    customer_name,
    phone_number,
    vehicle_info,
    report.identified_damage,
    report.structural_concerns,
    report.estimated_labor_hours,
    report.preliminary_cost_range,
    report.disclaimer,
    (image_urls || []).join('\n'),
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId: config.sheets.spreadsheetId,
    range: `${config.sheets.tab}!A:J`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [row] },
  });
}

export { HEADERS };
