export interface PoseLandmarkerLike {
  detectForVideo: (video: HTMLVideoElement, timestampMs: number) => {
    landmarks?: Array<Array<{ x: number; y: number; z?: number; visibility?: number }>>;
  };
  close?: () => void;
}

const MEDIAPIPE_VERSION = '0.10.18';
const VISION_BUNDLE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/vision_bundle.mjs`;
const VISION_WASM_ROOT = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

let cachedLandmarkerPromise: Promise<PoseLandmarkerLike> | null = null;

export async function loadPoseLandmarker(): Promise<PoseLandmarkerLike> {
  if (cachedLandmarkerPromise) {
    return cachedLandmarkerPromise;
  }

  cachedLandmarkerPromise = (async () => {
    const visionModule: any = await import(/* @vite-ignore */ VISION_BUNDLE_URL);
    const { FilesetResolver, PoseLandmarker } = visionModule;

    if (!FilesetResolver || !PoseLandmarker) {
      throw new Error('MediaPipe Tasks Vision bundle did not expose PoseLandmarker.');
    }

    const vision = await FilesetResolver.forVisionTasks(VISION_WASM_ROOT);

    try {
      return await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: POSE_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    } catch (gpuError) {
      console.warn('[SmartPE CV] GPU delegate unavailable, falling back to CPU delegate:', gpuError);
      return await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: POSE_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    }
  })().catch((err) => {
    cachedLandmarkerPromise = null;
    throw err;
  });

  return cachedLandmarkerPromise;
}
