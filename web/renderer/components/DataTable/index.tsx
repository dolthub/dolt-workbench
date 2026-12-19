import {
  CellEditability,
  getCellEditability,
} from "@components/CellButtons/utils";
import { useDataTableContext } from "@contexts/dataTable";
import { ErrorMsg, Loader } from "@dolthub/react-components";
import { Maybe } from "@dolthub/web-utils";
import {
  ColumnForDataTableFragment,
  RowForDataTableFragment,
} from "@gen/graphql-types";
import useRole from "@hooks/useRole";
import DataTableLayout from "@layouts/DataTableLayout";
import { ApolloErrorType } from "@lib/errors/types";
import { TableParams } from "@lib/params";
import { ReactNode } from "react";
import AddRowsButton from "./AddRowsButton";
import ReadOnlyNotice from "./ReadOnlyNotice";
import ShowAllColumns from "./ShowAllColumns";
import Table from "./Table";
import css from "./index.module.css";
import Warnings from "./Warnings";

const editNotices: Record<CellEditability, string | null> = {
  editable: null,
  unavailable: null,
  protectedSystemTable: "This system table is read-only.",
  keylessTable:
    "Existing rows can’t be edited here because this table has no primary key.",
  hiddenPrimaryKey: "Show all primary-key columns to edit existing rows.",
};

type Props = {
  editability?: CellEditability;
  hasMore?: boolean;
  loadMore: () => Promise<void>;
  rows?: RowForDataTableFragment[];
  columns?: ColumnForDataTableFragment[];
  message?: ReactNode | null;
  error?: ApolloErrorType;
  warnings?: Maybe<string[]>;
};

export function Inner({
  columns,
  rows,
  message = null,
  editability,
  ...props
}: Props) {
  const notice = editability && editNotices[editability];
  return (
    <div className={css.wrapper}>
      <div>
        <div className={css.top}>
          <div data-cy="data-table-message">{message}</div>
          {props.warnings && <Warnings warnings={props.warnings} />}
          <div className={css.columnControls}>
            {notice && <ReadOnlyNotice>{notice}</ReadOnlyNotice>}
            <ShowAllColumns />
          </div>
        </div>
        {rows && columns ? (
          <div className={css.bottom}>
            <Table {...props} rows={rows} columns={columns} />
          </div>
        ) : (
          <p data-cy="db-data-table-empty" className={css.noData}>
            No table data found
          </p>
        )}
        <ErrorMsg err={props.error} />
      </div>
      <div className={css.gradientOverlay} />
    </div>
  );
}

type DataTableParams = TableParams & { offset?: Maybe<number> };

function WithContext() {
  const {
    loading,
    loadingWorkingDiff,
    hasMore,
    hasMoreWorkingDiff,
    loadMore,
    loadMoreWorkingDiff,
    rows,
    workingDiffRows,
    columns,
    error,
    errorWorkingDiff,
    workingDiffRowsToggled,
    params,
    tableColumns,
  } = useDataTableContext();

  const { canWriteToDB } = useRole();

  const loadingRows = !workingDiffRowsToggled && loading && (!rows || !columns);
  const loadingWorkingDiffRows =
    workingDiffRowsToggled &&
    loadingWorkingDiff &&
    (!workingDiffRows || !columns);

  if (loadingRows || loadingWorkingDiffRows) {
    return <Loader loaded={false} />;
  }

  return (
    <Inner
      editability={getCellEditability(
        params.tableName,
        canWriteToDB,
        columns,
        tableColumns,
      )}
      loadMore={workingDiffRowsToggled ? loadMoreWorkingDiff : loadMore}
      rows={workingDiffRowsToggled ? workingDiffRows : rows}
      columns={columns}
      hasMore={workingDiffRowsToggled ? hasMoreWorkingDiff : hasMore}
      error={workingDiffRowsToggled ? errorWorkingDiff : error}
    />
  );
}

export default function DataTable(props: { params: DataTableParams }) {
  const params = { ...props.params, q: "" };
  return (
    <>
      <DataTableLayout params={params} tableName={props.params.tableName}>
        <WithContext />
      </DataTableLayout>
      <AddRowsButton {...props} />
    </>
  );
}
