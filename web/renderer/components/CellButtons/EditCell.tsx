import { Button } from "@dolthub/react-components";
import css from "./index.module.css";

type Props = {
  onClick: () => void;
  dataCy?: string;
};

export default function EditCell(props: Props) {
  return (
    <Button.Link
      onClick={props.onClick}
      className={css.button}
      data-cy={props.dataCy}
    >
      Edit Cell Value
    </Button.Link>
  );
}
