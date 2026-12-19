import { ColumnForDataTableFragment } from "@gen/graphql-types";
import { render, screen } from "@testing-library/react";
import { ReactElement } from "react";
import DataTable from ".";

const mockContext = jest.fn();
const mockRouter = jest.fn();
jest.mock("@contexts/dataTable", () => {
  return { useDataTableContext: () => mockContext() };
});
jest.mock("next/router", () => {
  return { useRouter: () => mockRouter() };
});
jest.mock(
  "@layouts/DataTableLayout",
  () =>
    ({ children }: { children: ReactElement }) =>
      children,
);
jest.mock("./AddRowsButton", () => () => null);
jest.mock("./Table", () => () => null);

const params = { databaseName: "db", tableName: "items", refName: "main" };
const id = { name: "id", type: "int", isPrimaryKey: true };
const tenant = { ...id, name: "tenant" };
const label = { name: "label", type: "text", isPrimaryKey: false };
const schema = [tenant, id, label];

function setGrid(
  tableName: string,
  tableColumns?: ColumnForDataTableFragment[],
  columns = tableColumns,
) {
  mockContext.mockReturnValue({
    params: { ...params, tableName },
    rows: [],
    columns,
    tableColumns,
    tableShape: true,
  });
  const projection =
    columns === tableColumns ? undefined : columns?.map(c => c.name);
  mockRouter.mockReturnValue({ query: { projection } });
}

it("shows the projection action and explains why existing rows cannot be edited until the full key is visible", () => {
  setGrid("items", schema, [id, label]);
  const { rerender } = render(<DataTable params={params} />);
  const notice = "Show all primary-key columns to edit existing rows.";
  expect(screen.getByText(notice)).toBeVisible();
  expect(screen.getByText("Show all columns")).toBeVisible();

  setGrid("items", schema);
  rerender(<DataTable params={params} />);
  expect(screen.queryByText(notice)).not.toBeInTheDocument();
  expect(screen.queryByText("Show all columns")).not.toBeInTheDocument();
});

it.each([
  [
    "items",
    "Existing rows can’t be edited here because this table has no primary key.",
  ],
  ["dolt_log", "This system table is read-only."],
])(
  "waits for schema before explaining the editing restriction on %s",
  (tableName, notice) => {
    setGrid(tableName);
    const { rerender } = render(
      <DataTable params={{ ...params, tableName }} />,
    );
    expect(screen.queryByText(notice)).not.toBeInTheDocument();

    setGrid(tableName, [label]);
    rerender(<DataTable params={{ ...params, tableName }} />);
    expect(screen.getByText(notice)).toBeVisible();
  },
);
