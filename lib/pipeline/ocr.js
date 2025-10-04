import { createWorker } from "tesseract.js"

/**
 * Performs OCR on an image buffer using a persistent Tesseract worker.
 * This is more robust for server-side environments than Tesseract.recognize().
 * @param {Buffer} buffer The image file buffer.
 * @returns {Promise<{raw_text: string, confidence: number}>}
 */
export async function ocrFromImageBuffer(buffer) {
  // createWorker is the recommended way for server-side/repeated OCR tasks.
  // It initializes a worker process that can be reused.
  const worker = await createWorker('eng');
  
  try {
    const { data } = await worker.recognize(buffer);
    const text = (data?.text || "").trim();
    // Confidence from Tesseract is 0-100, so we normalize it to 0-1.
    const confidence = typeof data?.confidence === "number" ? Math.max(0, Math.min(1, data.confidence / 100)) : 0.6;
    return { raw_text: text, confidence };
  } catch (error) {
    console.error("Error during OCR processing:", error);
    return { raw_text: "", confidence: 0.0, error: "OCR failed" };
  } finally {
    // It's crucial to terminate the worker to free up resources.
    await worker.terminate();
  }
}

/**
 * Wraps typed text in the same format as the OCR output for consistency.
 * @param {string} text The input text from the user.
 * @returns {{raw_text: string, confidence: number}}
 */
export function ocrFromTypedText(text) {
  const cleaned = (text || "").toString().trim();
  return { raw_text: cleaned, confidence: cleaned ? 0.95 : 0.0 };
}
