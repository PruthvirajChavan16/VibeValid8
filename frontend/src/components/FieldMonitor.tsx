import { useCallback, useEffect, useRef, useState } from 'react';
// NEW: import event types without bringing React in at runtime
import type { KeyboardEvent, ClipboardEvent, ChangeEvent } from 'react';
import {
  KeystrokeEvent,
  FieldFeatures,
  computeFeatures,
} from '../libs/features';

type FieldMonitorProps = {
  name: string;
  value: string;
  onChange: (next: string) => void;
  onFeatures?: (features: FieldFeatures) => void; // live updates
  placeholder?: string;
  type?: string;
  className?: string;
};

export function FieldMonitor({
  name,
  value,
  onChange,
  onFeatures,
  placeholder,
  type = 'text',
  className,
}: FieldMonitorProps) {
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [_endedAtMs, setEndedAtMs] = useState<number>(0); // Tracked for potential future use
  const eventsRef = useRef<KeystrokeEvent[]>([]);
  const focusedRef = useRef<boolean>(false);

  const ensureStarted = useCallback(() => {
    if (startedAtMs === 0) {
      const now = Date.now();
      setStartedAtMs(now);
      setEndedAtMs(now);
    }
  }, [startedAtMs]);

  const handleFocus = useCallback(() => {
    focusedRef.current = true;
    ensureStarted();
  }, [ensureStarted]);

  const handleBlur = useCallback(() => {
    focusedRef.current = false;
    const endTime = Date.now();
    setEndedAtMs(endTime);
    if (onFeatures) {
      const features = computeFeatures(
        value,
        eventsRef.current,
        startedAtMs || Date.now(),
        endTime
      );
      onFeatures(features);
    }
  }, [onFeatures, value, startedAtMs]);

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    ensureStarted();
    const now = Date.now();
    eventsRef.current.push({ t: now, kind: 'down', key: e.key });
    setEndedAtMs(now);
    
    // Debug: Log keystroke events (only for printable characters)
    if (e.key.length === 1) {
      console.log(`⌨️ Keystroke in ${name}:`, e.key, `Events: ${eventsRef.current.length}`);
    }
  }, [ensureStarted, name]);

  const handleKeyUp = useCallback((e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const now = Date.now();
    eventsRef.current.push({ t: now, kind: 'up', key: e.key });
    setEndedAtMs(now);
  }, []);

  const handlePaste = useCallback((_e: ClipboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    ensureStarted();
    const now = Date.now();
    eventsRef.current.push({ t: now, kind: 'paste' });
    setEndedAtMs(now);
    console.log(`📋 PASTE detected in ${name}! Total pastes: ${eventsRef.current.filter(e => e.kind === 'paste').length}`);
    // Let paste proceed; onChange will reflect new value
  }, [ensureStarted, name]);

  const handleChange = useCallback((e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    ensureStarted();
    onChange(e.target.value);
    setEndedAtMs(Date.now());
  }, [onChange, ensureStarted]);

  // Live features update on value changes while focused (debounced)
  useEffect(() => {
    if (!onFeatures || !focusedRef.current) return;
    
    // Debounce to prevent excessive calls
    const timeoutId = setTimeout(() => {
      const currentTime = Date.now();
      const features = computeFeatures(
        value,
        eventsRef.current,
        startedAtMs || currentTime,
        currentTime
      );
      onFeatures(features);
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, [value, onFeatures, startedAtMs]);

  // Reset when field is cleared programmatically
  useEffect(() => {
    if (value === '') {
      eventsRef.current = [];
      setStartedAtMs(0);
      setEndedAtMs(0);
    }
  }, [value]);

  // Split props so `type` is only applied to <input>, not <textarea>
  const baseProps = {
    name,
    value,
    onFocus: handleFocus,
    onBlur: handleBlur,
    onKeyDown: handleKeyDown,
    onKeyUp: handleKeyUp,
    onPaste: handlePaste,
    onChange: handleChange,
    placeholder,
    className: className || '',
  };
  const inputProps = {
    ...baseProps,
    type, // only for <input>
  };

  // You can switch to textarea for multi-line fields if needed.
  return type === 'textarea' ? (
    <textarea {...baseProps} />
  ) : (
    <input {...inputProps} />
  );
}