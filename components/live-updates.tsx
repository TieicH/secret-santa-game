"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

const INTERVAL_MS = 8_000;

// Shared so the tap on "Entrar" keeps sound unlocked once the next screen mounts.
let audio: AudioContext | undefined;

function playTing(context: AudioContext) {
  [
    { frequency: 1318.5, delay: 0 },
    { frequency: 1976, delay: 0.12 },
  ].forEach(({ frequency, delay }) => {
    const start = context.currentTime + delay;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.35, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency;
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.9);
  });
}

/** Plays a sound whenever `signal` grows. `poll` must be off while the wheel is on screen. */
export function LiveUpdates({ signal, poll }: { signal: number; poll: boolean }) {
  const router = useRouter();
  const previous = useRef(signal);

  useEffect(() => {
    // Browsers only allow sound after the person has interacted with the page.
    const unlock = () => {
      audio ??= new AudioContext();
      if (audio.state !== "running") void audio.resume();
    };
    document.addEventListener("click", unlock);
    return () => document.removeEventListener("click", unlock);
  }, []);

  useEffect(() => {
    if (signal > previous.current) {
      if (audio?.state === "running") playTing(audio);
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(150);
    }
    previous.current = signal;
  }, [signal]);

  useEffect(() => {
    if (!poll) return;
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const interval = setInterval(refresh, INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [poll, router]);

  return null;
}
