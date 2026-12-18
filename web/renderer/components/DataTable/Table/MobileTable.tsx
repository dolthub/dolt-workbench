import { Button } from "@dolthub/react-components";
import {
  ColumnForDataTableFragment,
  RowForDataTableFragment,
} from "@gen/graphql-types";
import Body from "./Body";
import Head from "./Head";
import css from "./index.module.css";

type Props = {
  hasMore?: boolean;
  loadMore: () => Promise<void>;
  rows: RowForDataTableFragment[];
  columns: ColumnForDataTableFragment[];
};

export default function MobileTable({ columns, rows, ...props }: Props) {
  return (
    <div className={css.mobileContainer}>
      <table className={css.dataTable} data-cy="mobile-db-data-table">
        <Head columns={columns} isMobile />
        <Body rows={rows} columns={columns} isMobile />
      </table>
      {props.hasMore && (
        <Button onClick={props.loadMore} className={css.mobileNextPageButton}>
          load more
        </Button>
      )}
    </div>
  );
}
