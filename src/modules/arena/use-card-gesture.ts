"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";

type CardButton = HTMLButtonElement;
type CardPointer = PointerEvent<CardButton>;

interface Gesture {
  target: CardButton;
  pointerId: number;
  startX: number;
  startY: number;
  origin: DOMRect;
  startTime: number;
  moved: boolean;
  previousY: number;
  previousTime: number;
  velocity: number;
  alreadySelected: boolean;
  reducedMotion: boolean;
}

interface CardGestureOptions {
  disabled: boolean;
  isSelected?: boolean;
  onPreview(): void;
  onCast(origin: DOMRect): boolean;
}

const baseTransform = "rotate(var(--card-fan-angle, 0deg))";
const resting = `perspective(640px) ${baseTransform}`;

function tilt(x: number, y: number) {
  const lift = Math.min(12, Math.max(-100, y));
  const slide = Math.min(28, Math.max(-28, x));
  return `perspective(640px) translate3d(${slide * 0.35}px,${lift}px,0) ${baseTransform} rotateX(${lift * 0.13}deg) rotateY(${slide * 0.45}deg)`;
}

function animateRelease(gesture: Gesture, from: string, cast: boolean) {
  const { target } = gesture;
  target.style.transform = "";
  if (gesture.reducedMotion) return;
  return target.animate(
    [{ transform: from }, {
      transform: cast ? "perspective(640px) translate3d(0,-210px,0) rotateX(-38deg) scale(0.86)" : resting,
      opacity: cast ? 0 : 1,
    }],
    { duration: cast ? 175 : 200, easing: "cubic-bezier(.2,.9,.25,1)" },
  );
}

export function useCardGesture({ disabled, isSelected = false, onPreview, onCast }: CardGestureOptions) {
  const active = useRef<Gesture | null>(null);
  const frame = useRef<number | null>(null);
  const release = useRef<Animation | undefined>(undefined);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    const gesture = active.current;
    active.current = null;
    if (gesture) {
      gesture.target.style.removeProperty("transform");
      if (gesture.target.hasPointerCapture(gesture.pointerId)) gesture.target.releasePointerCapture(gesture.pointerId);
    }
    release.current?.cancel();
  }, []);

  function begin(event: CardPointer) {
    if (active.current || disabled || !event.isPrimary || event.button !== 0) return;
    const target = event.currentTarget;
    release.current?.cancel();
    active.current = {
      target, pointerId: event.pointerId, origin: target.getBoundingClientRect(),
      startX: event.clientX, startY: event.clientY, previousY: event.clientY,
      startTime: event.timeStamp, previousTime: event.timeStamp, velocity: 0, alreadySelected: isSelected, moved: false,
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    };
    target.setPointerCapture(event.pointerId);
    if (!isSelected) onPreview();
  }

  function move(event: CardPointer) {
    const gesture = active.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const { clientX, clientY, timeStamp } = event;
    gesture.velocity = (clientY - gesture.previousY) / Math.max(timeStamp - gesture.previousTime, 1);
    gesture.moved ||= Math.hypot(clientX - gesture.startX, clientY - gesture.startY) >= 9;
    gesture.previousY = clientY;
    gesture.previousTime = timeStamp;
    if (gesture.reducedMotion) return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      gesture.target.style.transform = tilt(clientX - gesture.startX, clientY - gesture.startY);
    });
  }

  function finish(event: CardPointer, cancelled = false) {
    const gesture = active.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    active.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;

    const x = event.clientX - gesture.startX;
    const y = event.clientY - gesture.startY;
    const recentVelocity = event.timeStamp - gesture.previousTime < 90 ? gesture.velocity : 0;
    const upward = y < -54 || (y < -24 && recentVelocity < -0.4);
    const tapped = !gesture.moved && Math.hypot(x, y) < 9 && event.timeStamp - gesture.startTime < 360;
    const cast = !cancelled && !disabled && ((upward && -y > Math.abs(x) * 0.9) || (gesture.alreadySelected && tapped));
    const accepted = cast && onCast(gesture.origin);
    const transform = cancelled ? (gesture.target.style.transform || resting) : tilt(x, y);
    release.current = animateRelease(gesture, transform, accepted);
  }

  function click(event: MouseEvent<CardButton>) {
    if (event.detail !== 0 || disabled) return;
    if (isSelected) onCast(event.currentTarget.getBoundingClientRect());
    else onPreview();
  }

  return {
    onPointerDown: begin,
    onPointerMove: move,
    onPointerUp: finish,
    onPointerCancel: (event: CardPointer) => finish(event, true),
    onLostPointerCapture: (event: CardPointer) => finish(event, true),
    onClick: click,
  };
}
