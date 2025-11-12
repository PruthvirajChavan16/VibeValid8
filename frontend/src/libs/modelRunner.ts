/**
 * Model Runner: ONNX Runtime Web or fallback heuristic
 */

import { FieldFeatures } from './features';
import { heuristicScore } from './ValidationEngine';

let onnxSession: any = null;
let modelLoaded = false;

/**
 * Initialize ONNX model (if available)
 */
export async function loadModel(modelUrl?: string): Promise<boolean> {
  if (modelLoaded) return true;

  try {
    // Try to load ONNX Runtime Web
    const ort = await import('onnxruntime-web');
    
    if (!modelUrl) {
      // Use default model path or return false
      console.warn('No model URL provided, using heuristic fallback');
      return false;
    }

    onnxSession = await ort.InferenceSession.create(modelUrl);
    modelLoaded = true;
    console.log('ONNX model loaded successfully');
    return true;
  } catch (error) {
    console.warn('ONNX Runtime not available or model failed to load:', error);
    console.log('Falling back to heuristic scoring');
    return false;
  }
}

/**
 * Run model inference on features
 */
export async function runModel(features: FieldFeatures): Promise<number> {
  if (!modelLoaded || !onnxSession) {
    // Fallback to heuristic
    return heuristicScore(features);
  }

  try {
    // Convert features to tensor format
    // Expected input shape: [1, feature_count]
    const featureArray = [
      features.length,
      features.digitRatio,
      features.alphaRatio,
      features.specialCharRatio,
      features.avgKeystrokeInterval / 1000, // normalize to seconds
      features.pasteCount,
      features.typingSpeed,
      features.timeSpent / 1000, // normalize to seconds
      features.entropy,
      features.hasRapidTyping ? 1 : 0,
      features.hasIrregularPattern ? 1 : 0,
    ];

    const tensor = new Float32Array(featureArray);
    const inputTensor = new (await import('onnxruntime-web')).Tensor(
      'float32',
      tensor,
      [1, featureArray.length]
    );

    const feeds = { input: inputTensor };
    const results = await onnxSession.run(feeds);
    
    // Extract anomaly score from output
    // Assuming output is [1, 1] with score
    const output = results.output;
    const score = output.data[0];
    
    // Normalize to 0-1 range
    return Math.max(0, Math.min(1, score));
  } catch (error) {
    console.error('Model inference failed:', error);
    return heuristicScore(features);
  }
}

/**
 * Get model version from server
 */
export async function getModelVersion(apiBase: string): Promise<string | null> {
  try {
    const response = await fetch(`${apiBase}/model/version`);
    if (!response.ok) return null;
    const data = await response.json();
    return data.version || null;
  } catch (error) {
    console.warn('Failed to fetch model version:', error);
    return null;
  }
}

