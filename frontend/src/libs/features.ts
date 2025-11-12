/**
 * Feature extraction from typing behavior and field content
 */

export type KeystrokeEvent = {
  t: number; // timestamp in ms
  kind: 'down' | 'up' | 'paste';
  key?: string;
};

export type FieldFeatures = {
  length: number;
  digitRatio: number; // 0-1
  alphaRatio: number; // 0-1
  specialCharRatio: number; // 0-1
  avgKeystrokeInterval: number; // ms
  pasteCount: number;
  typingSpeed: number; // chars per second
  timeSpent: number; // ms
  entropy: number; // Shannon entropy (0-1 normalized)
  hasRapidTyping: boolean; // intervals < 50ms
  hasIrregularPattern: boolean; // high variance in intervals
};

/**
 * Compute Shannon entropy (normalized to 0-1)
 */
function computeEntropy(text: string): number {
  if (text.length === 0) return 0;
  const freq: Record<string, number> = {};
  for (const char of text) {
    freq[char] = (freq[char] || 0) + 1;
  }
  let entropy = 0;
  const len = text.length;
  for (const count of Object.values(freq)) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  // Normalize: max entropy for uniform distribution is log2(alphabet_size)
  // For typical text, normalize by log2(256) ≈ 8
  return Math.min(entropy / 8, 1);
}

/**
 * Extract features from field value and keystroke events
 */
export function computeFeatures(
  value: string,
  events: KeystrokeEvent[],
  startTime: number,
  endTime: number
): FieldFeatures {
  const length = value.length;
  const digitCount = (value.match(/\d/g) || []).length;
  const alphaCount = (value.match(/[a-zA-Z]/g) || []).length;
  const specialCount = length - digitCount - alphaCount;

  const digitRatio = length > 0 ? digitCount / length : 0;
  const alphaRatio = length > 0 ? alphaCount / length : 0;
  const specialCharRatio = length > 0 ? specialCount / length : 0;

  // Analyze keystroke intervals
  const keyDowns = events.filter(e => e.kind === 'down' && e.key && e.key.length === 1);
  const intervals: number[] = [];
  for (let i = 1; i < keyDowns.length; i++) {
    intervals.push(keyDowns[i].t - keyDowns[i - 1].t);
  }

  const pasteCount = events.filter(e => e.kind === 'paste').length;

  const avgInterval = intervals.length > 0
    ? intervals.reduce((a, b) => a + b, 0) / intervals.length
    : 0;

  const timeSpent = endTime - startTime;
  const typingSpeed = timeSpent > 0 && length > 0
    ? (length / (timeSpent / 1000))
    : 0;

  // Detect rapid typing (intervals < 50ms)
  const hasRapidTyping = intervals.some(iv => iv < 50 && iv > 0);

  // Detect irregular pattern (high variance in intervals)
  const variance = intervals.length > 1
    ? intervals.reduce((sum, iv) => sum + Math.pow(iv - avgInterval, 2), 0) / intervals.length
    : 0;
  const hasIrregularPattern = variance > Math.pow(avgInterval, 2) * 0.5 && intervals.length > 3;

  const entropy = computeEntropy(value);

  return {
    length,
    digitRatio,
    alphaRatio,
    specialCharRatio,
    avgKeystrokeInterval: avgInterval,
    pasteCount,
    typingSpeed,
    timeSpent,
    entropy,
    hasRapidTyping,
    hasIrregularPattern,
  };
}

