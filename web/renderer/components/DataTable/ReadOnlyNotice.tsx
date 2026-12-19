import { FiLock } from "react-icons/fi";
import css from "./index.module.css";

export default function ReadOnlyNotice({ children }: { children: string }) {
  return (
    <p className={css.readOnly}>
      <FiLock aria-hidden="true" />
      {children}
    </p>
  );
}
