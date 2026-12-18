import {
  ColumnForDataTableFragment,
  RowForDataTableFragment,
} from "@gen/graphql-types";
import { useReactiveWidth } from "@dolthub/react-hooks";
import DesktopTable from "./DesktopTable";
import MobileTable from "./MobileTable";

type Props = {
  hasMore?: boolean;
  loadMore: () => Promise<void>;
  rows: RowForDataTableFragment[];
  columns: ColumnForDataTableFragment[];
};

export default function Table(props: Props) {
  const { isMobile } = useReactiveWidth(1024);

  return isMobile ? <MobileTable {...props} /> : <DesktopTable {...props} />;
}
