import WidthHandle from "@components/util/WidthHandle";
import ChangeColumnStatusButton from "@components/CellButtons/ChangeColumnStatusButton";
import DropColumnButton from "@components/CellButtons/DropColumnButton";
import HideColumnButton from "@components/CellButtons/HideColumnButton";
import SortButton from "@components/CellButtons/SortButton";
import { useDataTableContext } from "@contexts/dataTable";
import { CellDropdown } from "@dolthub/react-components";
import { ColumnForDataTableFragment } from "@gen/graphql-types";
import { isLongContentType } from "@lib/dataTable";
import {
  CellStatusActionType,
  ColumnStatus,
  SetColumnStatus,
} from "@lib/tableTypes";
import { FiKey } from "react-icons/fi";
import cx from "classnames";
import { useState } from "react";
import css from "./index.module.css";

type Props = {
  col: ColumnForDataTableFragment;
  columns: ColumnForDataTableFragment[];
  isMobile?: boolean;
  columnStatus: ColumnStatus;
  setColumnStatus: SetColumnStatus;
  idx: number;
  onResizeColumn?: (index: number, width: number) => void;
};

export default function HeadCell({
  col,
  columns,
  isMobile,
  columnStatus,
  setColumnStatus,
  idx,
  onResizeColumn,
}: Props) {
  const { tableShape } = useDataTableContext();
  const [showDropdown, setShowDropdown] = useState(false);
  const showCollapseCellButton = isLongContentType(col.type, col.name);
  const dataCy = `${isMobile ? "mobile" : "desktop"}-db-data-table-column-${col.name}`;
  const dataCyDropDown = `${dataCy}-dropdown`;
  const dataCyDropDownSortButton = `${dataCyDropDown}-sort`;
  const showDropdownButton = tableShape || showCollapseCellButton;
  return (
    <th
      className={cx(css.cell, {
        [css.active]: showDropdown,
      })}
      data-cy={dataCy}
    >
      <span className={css.headerLabel} title={col.name}>
        {col.name}
        {col.isPrimaryKey && <FiKey className={css.key} />}
      </span>
      {showDropdownButton && (
        <CellDropdown
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          buttonClassName={css.menu}
          data-cy={dataCyDropDown}
        >
          <SortButton dir="ASC" col={col} dataCy={dataCyDropDownSortButton} />
          <SortButton dir="DESC" col={col} dataCy={dataCyDropDownSortButton} />
          <SortButton col={col} dataCy={dataCyDropDownSortButton} />
          <HideColumnButton col={col} columns={columns} />
          {!col.isPrimaryKey && <DropColumnButton col={col} />}
          {showCollapseCellButton && (
            <ChangeColumnStatusButton
              columnStatus={columnStatus}
              setColumnStatus={setColumnStatus}
              setShowDropdown={setShowDropdown}
              index={idx}
              newStatus={
                columnStatus[idx] === CellStatusActionType.Expand
                  ? CellStatusActionType.Collapse
                  : CellStatusActionType.Expand
              }
            />
          )}
        </CellDropdown>
      )}
      {onResizeColumn && (
        <WidthHandle
          label={`Resize ${col.name} column`}
          min={80}
          max={65536}
          onResize={width => onResizeColumn(idx, width)}
        />
      )}
    </th>
  );
}
