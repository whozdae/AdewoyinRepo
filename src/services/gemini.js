import { GoogleGenAI, Type } from '@google/genai';
import { config } from '../config.js';
import { fetchImagesAsInlineData } from './images.js';

const ai = new GoogleGenAI({ apiKey: config.gemini.apiKey });

/**
 * Strict JSON schema enforced on Gemini's output. Every field is required so
 * downstream consumers (the Sheets writer) can rely on a stable shape.
 */
const damageReportSchema = {
  type: Type.OBJECT,
  properties: {
    identified_damage: {
      type: Type.STRING,
      description: 'Plain-language summary of the visible damage to the vehicle.',
    },
    structural_concerns: {
      type: Type.STRING,
      description:
        'Any potential structural/frame/safety concerns, or "None apparent" if none are visible.',
    },
    estimated_labor_hours: {
      type: Type.STRING,
      description: 'Estimated labor as a range string, e.g. "5-8 hours".',
    },
    preliminary_cost_range: {
      type: Type.STRING,
      description: 'Preliminary repair cost as a range string, e.g. "$600-$900".',
    },
    disclaimer: {
      type: Type.STRING,
      description:
        'A short disclaimer that this is an AI-generated, non-binding preliminary estimate.',
    },
  },
  required: [
    'identified_damage',
    'structural_concerns',
    'estimated_labor_hours',
    'preliminary_cost_range',
    'disclaimer',
  ],
  propertyOrdering: [
    'identified_damage',
    'structural_concerns',
    'estimated_labor_hours',
    'preliminary_cost_range',
    'disclaimer',
  ],
};

function buildPrompt({ vehicle_info }) {
  return [
    'You are an expert auto body damage estimator at a collision repair shop.',
    'Analyze the attached photos of a customer vehicle and produce a preliminary',
    'damage assessment and repair estimate.',
    '',
    `Vehicle information provided by the customer: ${vehicle_info || 'Not provided'}.`,
    '',
    'Base your assessment only on what is visible in the images. Give realistic',
    'labor-hour and cost ranges typical for US collision repair shops. Always',
    'include a disclaimer that this is a non-binding, AI-generated preliminary',
    'estimate and that an in-person inspection is required for a final quote.',
  ].join('\n');
}

/**
 * Run a damage analysis: fetch images, send them with the prompt to Gemini,
 * and return the validated structured report object.
 *
 * @param {{ vehicle_info: string, image_urls: string[] }} input
 * @returns {Promise<{
 *   identified_damage: string,
 *   structural_concerns: string,
 *   estimated_labor_hours: string,
 *   preliminary_cost_range: string,
 *   disclaimer: string,
 * }>}
 */
export async function analyzeDamage({ vehicle_info, image_urls }) {
  const imageParts = await fetchImagesAsInlineData(image_urls);

  const contents = [
    {
      role: 'user',
      parts: [{ text: buildPrompt({ vehicle_info }) }, ...imageParts],
    },
  ];

  const response = await ai.models.generateContent({
    model: config.gemini.model,
    contents,
    config: {
      responseMimeType: 'application/json',
      responseSchema: damageReportSchema,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`Failed to parse Gemini JSON output: ${err.message}`);
  }
}
