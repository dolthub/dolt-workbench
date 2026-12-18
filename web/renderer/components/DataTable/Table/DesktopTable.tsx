import { useDataTableContext } from "@contexts/dataTable";
import {
  ColumnForDataTableFragment,
  RowForDataTableFragment,
} from "@gen/graphql-types";
import { ColumnStatus, SetColumnStatus } from "@lib/tableTypes";
import cx from "classnames";
import { useRef, useState } from "react";
import InfiniteScroll from "react-infinite-scroller";
import Body from "./Body";
import Head from "./Head";
import css from "./index.module.css";

type GridProps = {
  rows: RowForDataTableFragment[];
  columns: ColumnForDataTableFragment[];
  columnStatus: ColumnStatus;
  setColumnStatus: SetColumnStatus;
};

type Props = GridProps & {
  hasMore?: boolean;
  loadMore: () => Promise<void>;
};

export default function DesktopTable({ hasMore, loadMore, ...props }: Props) {
  const { params } = useDataTableContext();
  const shape = JSON.stringify([
    params.databaseName,
    params.refName,
    params.schemaName,
    params.tableName,
    params.q,
    props.columns.map(col => [col.name, col.type]),
  ]);
  return (
    <InfiniteScroll
      className={cx(css.desktopContainer, {
        [css.containerNoTable]: !params.tableName,
      })}
      hasMore={hasMore}
      loadMore={loadMore}
      pageStart={0}
      loader={
        <div className={css.loader} key={0}>
          Loading rows ...
        </div>
      }
      useWindow={false}
      initialLoad
      getScrollParent={() => document.getElementById("main-content")}
    >
      <ResizableTable key={shape} {...props} />
    </InfiniteScroll>
  );
}

function ResizableTable({
  columns,
  rows,
  columnStatus,
  setColumnStatus,
}: GridProps) {
  const { showingWorkingDiff, pendingRow } = useDataTableContext();
  const table = useRef<HTMLTableElement>(null);
  const [widths, setWidths] = useState<number[]>();
  const [resized, setResized] = useState<ReadonlySet<number>>(() => new Set());

  const resizeColumn = (index: number, width: number) => {
    const header = table.current?.tHead?.rows[0];
    if (!header) return;
    // Freeze the auto layout on the first resize, including the row actions.
    const next = widths
      ? [...widths]
      : Array.from(header.cells, cell => cell.getBoundingClientRect().width);
    next[index + 1] = width;
    setWidths(next);
    if (!resized.has(index)) setResized(new Set(resized).add(index));
  };

  // The pending insert row has an extra submit button after the data columns.
  const tracks = widths && (pendingRow ? [...widths, 128] : widths);
  return (
    <table
      ref={table}
      className={cx(css.dataTable, {
        [css.tableWithDiff]: showingWorkingDiff,
        [css.fixedLayout]: !!tracks,
      })}
      style={
        tracks && { width: tracks.reduce((total, width) => total + width, 0) }
      }
      data-cy="desktop-db-data-table"
    >
      {tracks && (
        <colgroup>
          {tracks.map((width, index) => (
            <col key={index} style={{ width }} />
          ))}
        </colgroup>
      )}
      <Head
        columns={columns}
        columnStatus={columnStatus}
        setColumnStatus={setColumnStatus}
        onResizeColumn={resizeColumn}
      />
      <Body
        rows={rows}
        columns={columns}
        columnStatus={columnStatus}
        resizedColumns={resized}
      />
    </table>
  );
}
