import { excerpt, prettyJSONText } from "@dolthub/web-utils";
import { ColumnForDataTableFragment } from "@gen/graphql-types";
import { getBitDisplayValue, isLongContentType } from "@lib/dataTable";
import { CellStatusActionType, SetCellStatusAction } from "@lib/tableTypes";
import { useMemo, useState } from "react";

const excerptLength = 40;

type ReturnType = {
  displayCellVal: string;
  cellStatus: CellStatusActionType;
  setCellStatus: SetCellStatusAction;
};

export default function useCellDisplayValue(
  value: string,
  currCol: ColumnForDataTableFragment,
  manuallySized = false,
): ReturnType {
  const [cellStatus, setCellStatus] = useState<CellStatusActionType>(() =>
    currCol.type === "json" || currCol.name.toLowerCase() === "plan"
      ? CellStatusActionType.Expand
      : CellStatusActionType.Collapse,
  );
  const displayCellVal = useMemo(
    () => getCellValue(value, currCol, cellStatus, manuallySized),
    [value, currCol, cellStatus, manuallySized],
  );

  return { displayCellVal, cellStatus, setCellStatus };
}

function getCellValue(
  value: string,
  currCol: ColumnForDataTableFragment,
  cellStatusAction: CellStatusActionType,
  manuallySized: boolean,
): string {
  if (value === "NULL") return value;
  const isLongContent = isLongContentType(currCol.type, currCol.name);
  if (isLongContent) {
    if (
      currCol.type === "json" &&
      cellStatusAction === CellStatusActionType.Expand &&
      value !== "NULL"
    ) {
      return prettyJSONText(value);
    }
    if (cellStatusAction === CellStatusActionType.Expand) {
      return value;
    }
  }

  if (currCol.type === "bit(1)") {
    return getBitDisplayValue(value);
  }
  return manuallySized ? value : excerpt(value, excerptLength);
}
