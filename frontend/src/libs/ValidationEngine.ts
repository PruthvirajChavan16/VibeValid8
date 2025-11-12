/**
 * Validation Engine: Rule-based + Predictive validation
 */

import { FieldFeatures } from './features';

export type ValidationRule = {
  type: 'required' | 'regex' | 'numeric' | 'email' | 'custom';
  pattern?: string; // for regex
  min?: number; // for numeric
  max?: number; // for numeric
  message?: string;
  validator?: (value: string, features: FieldFeatures) => boolean;
};

export type ValidationResult = {
  isValid: boolean;
  score: number; // 0-1, anomaly score (higher = more suspicious)
  errors: string[];
  warnings: string[];
  suspicious: boolean; // true if score > threshold
};

/**
 * Heuristic-based anomaly scorer (fallback when ONNX model unavailable)
 */
export function heuristicScore(features: FieldFeatures): number {
  let score = 0;

  // Rapid typing suggests automation (< 50ms intervals)
  if (features.hasRapidTyping) {
    score += 0.35;
  }

  // Irregular patterns suggest copy-paste or manipulation
  if (features.hasIrregularPattern) {
    score += 0.25;
  }

  // Multiple pastes are suspicious (1 paste = warning, 2+ = suspicious)
  if (features.pasteCount >= 2) {
    score += 0.3 + ((features.pasteCount - 2) * 0.1);
  } else if (features.pasteCount === 1) {
    score += 0.15; // Just a warning
  }

  // Very high typing speed (> 20 chars/sec is bot-like)
  if (features.typingSpeed > 25) {
    score += 0.3;
  } else if (features.typingSpeed > 18) {
    score += 0.15;
  }

  // Very low entropy (repetitive patterns)
  if (features.entropy < 0.15 && features.length > 5) {
    score += 0.2;
  }

  // Unusually fast completion (< 300ms for 10+ chars)
  if (features.timeSpent > 0 && features.length > 10 && features.timeSpent < 300) {
    score += 0.35;
  }

  // Cap at 1.0
  return Math.min(score, 1);
}

/**
 * Run rule-based validation
 */
function validateRules(
  value: string,
  features: FieldFeatures,
  rules: ValidationRule[]
): { isValid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const rule of rules) {
    switch (rule.type) {
      case 'required':
        if (!value || value.trim().length === 0) {
          errors.push(rule.message || 'This field is required');
        }
        break;

      case 'regex':
        if (value && rule.pattern) {
          const regex = new RegExp(rule.pattern);
          if (!regex.test(value)) {
            errors.push(rule.message || 'Invalid format');
          }
        }
        break;

      case 'numeric':
        const num = parseFloat(value);
        if (isNaN(num)) {
          errors.push(rule.message || 'Must be a number');
        } else {
          if (rule.min !== undefined && num < rule.min) {
            errors.push(rule.message || `Must be at least ${rule.min}`);
          }
          if (rule.max !== undefined && num > rule.max) {
            errors.push(rule.message || `Must be at most ${rule.max}`);
          }
        }
        break;

      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (value && !emailRegex.test(value)) {
          errors.push(rule.message || 'Invalid email format');
        }
        break;

      case 'custom':
        if (rule.validator && !rule.validator(value, features)) {
          errors.push(rule.message || 'Validation failed');
        }
        break;
    }
  }

  // Warnings for suspicious behavior (only show if actually suspicious)
  if (features.pasteCount >= 2) {
    warnings.push('⚠️ Multiple pastes detected - please verify data');
  } else if (features.pasteCount === 1) {
    warnings.push('ℹ️ Paste detected');
  }
  
  if (features.hasRapidTyping && features.typingSpeed > 20) {
    warnings.push('⚠️ Unusually fast typing detected');
  }
  
  if (features.typingSpeed > 25) {
    warnings.push('⚠️ Very high typing speed detected');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Main validation function
 */
export function validate(
  value: string,
  features: FieldFeatures,
  rules: ValidationRule[],
  anomalyThreshold: number = 0.4,
  useModel: boolean = false,
  modelScore?: number
): ValidationResult {
  // Step 1: Rule-based validation
  const ruleResult = validateRules(value, features, rules);

  // Step 2: Predictive/anomaly detection
  const anomalyScore = useModel && modelScore !== undefined
    ? modelScore
    : heuristicScore(features);

  const suspicious = anomalyScore > anomalyThreshold;

  return {
    isValid: ruleResult.isValid,
    score: anomalyScore,
    errors: ruleResult.errors,
    warnings: ruleResult.warnings,
    suspicious,
  };
}

