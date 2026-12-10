"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import type { ArenaMotion } from "./arena-motion";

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
  previousX: number;
  previousY: number;
  previousTime: number;
  vx: number;
  vy: number;
  alreadySelected: boolean;
}

interface CardGestureOptions {
  disabled: boolean;
  motion: ArenaMotion;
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

function animateRelease(target: CardButton, from: string, motion: ArenaMotion, direction?: { x: number; y: number }) {
  target.style.removeProperty("transform");
  if (motion === "reduced" || (!direction && from === resting)) return;
  let destination = resting;
  if (direction) {
    const length = Math.hypot(direction.x, direction.y);
    const distance = motion === "full" ? 225 : 104;
    const x = distance * direction.x / length;
    const y = distance * direction.y / length;
    destination = `perspective(640px) translate3d(${x}px,${y}px,0) ${baseTransform} rotateZ(${x * .16}deg) rotateX(-42deg) scale(.83)`;
  }
  return target.animate(
    [{ transform: from, opacity: 1 }, { transform: destination, opacity: direction ? 0 : 1 }],
    { duration: direction ? 220 : 180, easing: "cubic-bezier(.2,.9,.25,1)" },
  );
}

export function useCardGesture({ disabled, isSelected = false, motion, onPreview, onCast }: CardGestureOptions) {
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

  useEffect(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    active.current?.target.style.removeProperty("transform");
    release.current?.cancel();
  }, [motion]);

  function begin(event: CardPointer) {
    if (active.current || disabled || !event.isPrimary || event.button !== 0) return;
    const target = event.currentTarget;
    release.current?.cancel();
    active.current = {
      target, pointerId: event.pointerId, origin: target.getBoundingClientRect(),
      startX: event.clientX, startY: event.clientY, previousX: event.clientX, previousY: event.clientY,
      startTime: event.timeStamp, previousTime: event.timeStamp, vx: 0, vy: 0, alreadySelected: isSelected, moved: false,
    };
    target.setPointerCapture(event.pointerId);
    if (!isSelected) onPreview();
  }

  function move(event: CardPointer) {
    const gesture = active.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const { clientX, clientY, timeStamp } = event;
    const elapsed = Math.max(timeStamp - gesture.previousTime, 1);
    gesture.vx = (clientX - gesture.previousX) / elapsed;
    gesture.vy = (clientY - gesture.previousY) / elapsed;
    gesture.moved ||= Math.hypot(clientX - gesture.startX, clientY - gesture.startY) >= 9;
    gesture.previousX = clientX;
    gesture.previousY = clientY;
    gesture.previousTime = timeStamp;
    if (motion === "reduced") return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const strength = motion === "full" ? 1 : .55;
      gesture.target.style.transform = tilt((clientX - gesture.startX) * strength, (clientY - gesture.startY) * strength);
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
    const recentVelocity = event.timeStamp - gesture.previousTime < 90 ? gesture.vy : 0;
    const upward = y < -54 || (y < -24 && recentVelocity < -0.4);
    const tapped = !gesture.moved && Math.hypot(x, y) < 9 && event.timeStamp - gesture.startTime < 360;
    const cast = !cancelled && !disabled && ((upward && -y > Math.abs(x) * 0.9) || (gesture.alreadySelected && tapped));
    const accepted = cast && onCast(gesture.origin);
    const direction = !accepted ? undefined : tapped ? { x: 0, y: -1 }
      : recentVelocity < -.15 ? { x: gesture.vx, y: recentVelocity } : { x, y };
    const transform = gesture.target.style.transform || resting;
    release.current = animateRelease(gesture.target, transform, motion, direction);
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
