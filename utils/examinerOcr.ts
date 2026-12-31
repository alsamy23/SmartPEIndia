/**
 * On-device OCR for the examiner's printed name-list printout.
 *
 * The photo never leaves the phone: Tesseract.js (WebAssembly) runs in a
 * Web Worker in the browser. Only the OCR library/core/language files are
 * downloaded once from the jsDelivr CDN (already allowed by the site CSP);
 * no image, name or marks are sent to any server or AI.
 * Recognized text is returned for the teacher to correct before filling.
 */

interface TesseractGlobal {
  createWorker: (
    lang: string,
    oem: number,
    options: Record<string, unknown>,
  ) => Promise<{
    recognize: (image: File) => Promise<{ data: { text: string } }>;
    terminate: () => Promise<void>;
  }>;
}

const SCRIPT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.0.0/dist/tesseract.min.js';

let scriptPromise: Promise<TesseractGlobal> | null = null;

const loadTesseract = (): Promise<TesseractGlobal> => {
  const w = window as unknown as { Tesseract?: TesseractGlobal };
  if (w.Tesseract) return Promise.resolve(w.Tesseract);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => {
        if (w.Tesseract) resolve(w.Tesseract);
        else reject(new Error('OCR library did not load'));
      };
      script.onerror = () => { scriptPromise = null; reject(new Error('OCR library download failed')); };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
};

/**
 * Recognize printed English text from a photo/scan on this device.
 * onProgress receives 0-100. Throws on load/recognition failure so the
 * caller can fall back honestly to paste/type with the photo as reference.
 */
export const recognizeNameListPhoto = async (
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> => {
  const Tesseract = await loadTesseract();
  const worker = await Tesseract.createWorker('eng', 1, {
    workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.0.0/dist/worker.min.js',
    corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.0.0',
    logger: (m: { status?: string; progress?: number }) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(Math.round(m.progress * 100));
      }
    },
  });
  try {
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('OCR timed out')), 120000));
    const result = await Promise.race([worker.recognize(file), timeout]);
    return (result.data.text || '').trim();
  } finally {
    try { await worker.terminate(); } catch { /* already closed */ }
  }
};
