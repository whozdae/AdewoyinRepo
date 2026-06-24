import 'dotenv/config';

/**
 * Centralized, validated environment configuration.
 * Throws early (at startup) if a required variable is missing so we never
 * fail deep inside a request handler.
 */
function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

export const config = {
  port: Number(process.env.PORT) || 3000,

  gemini: {
    apiKey: required('GEMINI_API_KEY'),
    model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  },

  sheets: {
    spreadsheetId: required('GOOGLE_SHEETS_ID'),
    tab: process.env.GOOGLE_SHEETS_TAB?.trim() || 'Leads',
    // Auth: prefer inline JSON, fall back to a key file path.
    serviceAccountJson: process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim() || null,
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim() || null,
  },
};
