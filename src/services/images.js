/**
 * Image fetching utilities.
 *
 * Downloads each remote image and converts it into a Gemini `inlineData`
 * block: { inlineData: { mimeType, data (base64) } }.
 */

const SUPPORTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB safety cap per image.

/**
 * Best-effort mime type detection: trust the Content-Type header, otherwise
 * fall back to the URL extension, otherwise default to image/jpeg.
 */
function resolveMimeType(contentType, url) {
  const headerType = contentType?.split(';')[0]?.trim().toLowerCase();
  if (headerType && SUPPORTED_MIME_TYPES.has(headerType)) {
    return headerType;
  }

  const lowerUrl = url.toLowerCase();
  if (lowerUrl.endsWith('.png')) return 'image/png';
  if (lowerUrl.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/**
 * Fetch a single image URL and return a Gemini inlineData part.
 * @param {string} url
 * @returns {Promise<{ inlineData: { mimeType: string, data: string } }>}
 */
export async function fetchImageAsInlineData(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch image (${response.status}): ${url}`);
  }

  const mimeType = resolveMimeType(response.headers.get('content-type'), url);
  const arrayBuffer = await response.arrayBuffer();

  if (arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error(`Image exceeds ${MAX_IMAGE_BYTES} byte limit: ${url}`);
  }

  return {
    inlineData: {
      mimeType,
      data: Buffer.from(arrayBuffer).toString('base64'),
    },
  };
}

/**
 * Fetch many image URLs concurrently. Rejects if any single fetch fails so
 * the caller can surface a clear error rather than silently dropping images.
 * @param {string[]} urls
 */
export async function fetchImagesAsInlineData(urls) {
  return Promise.all(urls.map(fetchImageAsInlineData));
}
