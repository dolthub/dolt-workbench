import cx from "classnames";
import { ReactNode, useEffect, useRef, useState } from "react";
import WidthHandle from "../WidthHandle";
import css from "./index.module.css";

type Props = { open: boolean; className: string; children: ReactNode };

export default function ResizableSidebar({ open, className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [maxWidth, setMaxWidth] = useState(384);

  useEffect(() => {
    const layout = ref.current?.parentElement;
    if (!layout) return;
    const observer = new ResizeObserver(([entry]) => {
      setMaxWidth(Math.floor(entry.contentRect.width * 0.6));
    });
    observer.observe(layout);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={cx(className, { [css.open]: open })}>
      {children}
      {open && (
        <WidthHandle
          label="Resize left panel"
          min={Math.min(256, maxWidth)}
          max={maxWidth}
          onResize={width => {
            // Share the width across database pages until the workbench reloads.
            document.documentElement.style.setProperty(
              "--workbench-sidebar-width",
              `${width}px`,
            );
          }}
        />
      )}
    </div>
  );
}
