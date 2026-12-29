import EditCellInput from "@components/EditCellInput";
import { getDisplayValue, isNullValue } from "@dolthub/web-utils";
import {
  ColumnForDataTableFragment,
  ColumnValue,
  RowForDataTableFragment,
} from "@gen/graphql-types";
import { CellStatusActionType, ColumnStatus } from "@lib/tableTypes";
import cx from "classnames";
import { memo, useState } from "react";
import CreateTableCell from "./AceCell";
import CellDropdown from "./CellDropdown";
import css from "./index.module.css";
import useCellDisplayValue from "./useCellDisplayValue";
import { getDiffTypeClassnameForCell, getShowAceEditorForCell } from "./utils";

type Props = {
  cell: ColumnValue;
  cidx: number;
  ridx: number;
  row: RowForDataTableFragment;
  columns: ColumnForDataTableFragment[];
  canEdit: boolean;
  columnStatus: ColumnStatus;
  isMobile?: boolean;
  q?: string | string[];
};

function Cell(props: Props): JSX.Element {
  const [showDropdown, setShowDropdown] = useState(false);
  const [editing, setEditing] = useState(false);
  const isEditing = props.canEdit && editing;
  const onEdit = () => setEditing(true);
  const rawVal = props.cell.displayValue;
  const value = getDisplayValue(rawVal);
  const currentCol = props.columns[props.cidx];
  const isPK = currentCol.isPrimaryKey;
  const className = getDiffTypeClassnameForCell(
    props.columns,
    props.row,
    currentCol,
  );
  const showAceCell = getShowAceEditorForCell(currentCol, props.q);
  const dataCy = `${props.isMobile ? "mobile-" : "desktop-"}db-data-table-row-${
    props.ridx
  }-col-${props.cidx}`;

  const { displayCellVal, cellStatus, setCellStatus } = useCellDisplayValue(
    props.columnStatus,
    props.cidx,
    value,
    currentCol,
  );

  if (showAceCell) {
    return (
      <CreateTableCell
        value={value}
        data-cy={dataCy}
        showDropdown={showDropdown}
        setShowDropdown={setShowDropdown}
      />
    );
  }

  return (
    <td
      title={value}
      data-cy={dataCy}
      className={cx(css.cell, className, {
        [css.primaryKey]: isPK,
        [css.active]: showDropdown,
        [css.cellIsNull]: isNullValue(props.cell.displayValue),
        [css.longContent]:
          props.columnStatus[props.cidx] === CellStatusActionType.Expand ||
          cellStatus === CellStatusActionType.Expand,
        [css.wideCell]:
          props.columns.length === 1 &&
          currentCol.name.toLowerCase() === "plan",
      })}
    >
      {isEditing ? (
        <EditCellInput
          row={props.row}
          queryCols={props.columns}
          value={rawVal}
          currentCol={currentCol}
          cancelEditing={() => {
            setEditing(false);
            setShowDropdown(false);
          }}
          dataCy={`${dataCy}-edit-input`}
        />
      ) : (
        <span onDoubleClick={props.canEdit ? onEdit : undefined}>
          {displayCellVal}
        </span>
      )}
      {!isEditing && (
        <CellDropdown
          {...props}
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          value={value}
          rawVal={rawVal}
          currentCol={currentCol}
          onEdit={onEdit}
          cellStatus={cellStatus}
          setCellStatus={setCellStatus}
          dataCy={`${dataCy}-dropdown`}
        />
      )}
    </td>
  );
}

export default memo(Cell);
