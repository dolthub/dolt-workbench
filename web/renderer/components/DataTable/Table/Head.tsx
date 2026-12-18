import { useDataTableContext } from "@contexts/dataTable";
import { ColumnForDataTableFragment } from "@gen/graphql-types";
import { AiOutlinePlusCircle } from "react-icons/ai";
import { ColumnStatus, SetColumnStatus } from "@lib/tableTypes";
import { getTableColsFromQueryCols } from "@components/CellButtons/utils";
import { Btn } from "@dolthub/react-components";
import { useMemo } from "react";
import HeadCell from "./HeadCell";
import css from "./index.module.css";

type Props = {
  columns: ColumnForDataTableFragment[];
  isMobile?: boolean;
  onResizeColumn?: (index: number, width: number) => void;
  columnStatus: ColumnStatus;
  setColumnStatus: SetColumnStatus;
};

export default function Head(props: Props) {
  const { columns, onAddEmptyRow, pendingRow, isMutation, tableShape } =
    useDataTableContext();
  const cols = useMemo(
    () => getTableColsFromQueryCols(props.columns, columns),
    [props.columns, columns],
  );

  return (
    <thead>
      <tr
        data-cy={`${
          props.isMobile ? "mobile-" : "desktop-"
        }db-data-table-columns`}
      >
        <th>
          {tableShape && !pendingRow?.columnValues.length && !isMutation && (
            <Btn
              onClick={() => {
                onAddEmptyRow();
              }}
              disabled={!!pendingRow?.columnValues.length}
              className={css.addRowBtn}
            >
              <AiOutlinePlusCircle />
            </Btn>
          )}
        </th>
        {cols.map((c, i) => (
          <HeadCell
            {...props}
            key={JSON.stringify([c.name, i])}
            col={c}
            idx={i}
          />
        ))}
      </tr>
    </thead>
  );
}
