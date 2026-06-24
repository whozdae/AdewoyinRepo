import { Router } from 'express';
import { analyzeDamage } from '../services/gemini.js';
import { appendLeadRow } from '../services/sheets.js';

export const webhookRouter = Router();

/**
 * Validate the incoming payload. Returns an array of human-readable errors
 * (empty array means the payload is valid).
 */
function validatePayload(body) {
  const errors = [];
  const { customer_name, phone_number, vehicle_info, image_urls } = body || {};

  if (!customer_name || typeof customer_name !== 'string') {
    errors.push('customer_name is required and must be a string.');
  }
  if (!phone_number || typeof phone_number !== 'string') {
    errors.push('phone_number is required and must be a string.');
  }
  if (!vehicle_info || typeof vehicle_info !== 'string') {
    errors.push('vehicle_info is required and must be a string.');
  }
  if (!Array.isArray(image_urls) || image_urls.length === 0) {
    errors.push('image_urls is required and must be a non-empty array of URLs.');
  } else if (!image_urls.every((u) => typeof u === 'string' && u.trim())) {
    errors.push('image_urls must contain only non-empty string URLs.');
  }

  return errors;
}

/**
 * POST /api/webhook
 * Accepts a new intake, runs the Gemini damage analysis, appends the lead to
 * the Google Sheets dashboard, and returns the structured report.
 */
webhookRouter.post('/webhook', async (req, res) => {
  const errors = validatePayload(req.body);
  if (errors.length) {
    return res.status(400).json({ error: 'Invalid payload', details: errors });
  }

  const { customer_name, phone_number, vehicle_info, image_urls } = req.body;

  try {
    const report = await analyzeDamage({ vehicle_info, image_urls });

    // Persist the lead. Don't fail the whole request if logging hiccups —
    // surface it but still return the analysis to the caller.
    let logged = true;
    try {
      await appendLeadRow({
        customer_name,
        phone_number,
        vehicle_info,
        image_urls,
        report,
      });
    } catch (sheetErr) {
      logged = false;
      console.error('[webhook] Failed to append lead to Google Sheets:', sheetErr.message);
    }

    return res.status(200).json({
      status: 'ok',
      logged_to_sheet: logged,
      customer: { customer_name, phone_number, vehicle_info },
      report,
    });
  } catch (err) {
    console.error('[webhook] Analysis failed:', err);
    return res.status(502).json({ error: 'Damage analysis failed', detail: err.message });
  }
});
