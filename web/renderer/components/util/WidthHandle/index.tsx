import { useEffect, useRef, useState } from "react";
import css from "./index.module.css";

type Props = {
  label: string;
  min: number;
  max: number;
  onResize: (width: number) => void;
};

export default function WidthHandle({ label, min, max, onResize }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ id: number; x: number; width: number } | null>(null);
  const [width, setWidth] = useState(min);

  useEffect(() => {
    const target = ref.current?.parentElement;
    if (!target) return;
    const observer = new ResizeObserver(() => {
      setWidth(Math.round(target.getBoundingClientRect().width));
    });
    observer.observe(target, { box: "border-box" });
    return () => observer.disconnect();
  }, []);

  const resize = (next: number) => onResize(Math.min(max, Math.max(min, next)));

  return (
    <span
      ref={ref}
      className={css.handle}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      aria-valuetext={`${width} pixels`}
      title={label}
      onKeyDown={event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        const target = event.currentTarget.parentElement;
        if (!target) return;
        event.preventDefault();
        event.stopPropagation();
        resize(
          target.getBoundingClientRect().width +
            (event.key === "ArrowRight" ? 16 : -16),
        );
      }}
      onPointerDown={event => {
        const target = event.currentTarget.parentElement;
        if (!target || event.button !== 0 || drag.current) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          id: event.pointerId,
          x: event.clientX,
          width: target.getBoundingClientRect().width,
        };
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (start?.id === event.pointerId)
          resize(start.width + event.clientX - start.x);
      }}
      onPointerUp={event => {
        if (drag.current?.id !== event.pointerId) return;
        event.currentTarget.releasePointerCapture(event.pointerId);
        drag.current = null;
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    />
  );
}
