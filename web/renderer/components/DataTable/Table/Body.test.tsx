import { MockedProvider } from "@apollo/client/testing";
import { getDisplayValue, NULL_VALUE } from "@dolthub/web-utils";
import { ColumnForDataTableFragment } from "@gen/graphql-types";
import { setup } from "@lib/testUtils.test";
import { screen, within } from "@testing-library/react";
import Body from "./Body";

const mockDataTable = jest.fn();
const mockMutate = jest.fn().mockResolvedValue({ success: false });
jest.mock("@hooks/useMutation", () => () => {
  return { mutateFn: mockMutate };
});
jest.mock("@contexts/dataTable", () => {
  return {
    useDataTableContext: () => mockDataTable(),
  };
});
jest.mock("@contexts/sqleditor", () => {
  return {
    useSqlEditorContext: () => {
      return {};
    },
  };
});
jest.mock("next/router", () => {
  return {
    useRouter: () => {
      return { query: {} };
    },
  };
});
jest.mock("@components/util/NotDoltWrapper", () => () => null);

const tenant = { name: "tenant", type: "int", isPrimaryKey: true };
const id = { ...tenant, name: "id" };
const label = { name: "label", type: "text", isPrimaryKey: false };
const tableColumns = [tenant, id, label];
const values = { tenant: "7", id: "42", label: "sample" };

function setupGrid(
  columns: ColumnForDataTableFragment[],
  cellValues: Record<string, string> = values,
) {
  mockDataTable.mockReturnValue({
    params: { databaseName: "db", tableName: "items", refName: "main" },
    tableColumns,
    columns,
    tableShape: true,
  });
  const row = {
    columnValues: columns.map(col => {
      return {
        displayValue: cellValues[col.name],
      };
    }),
  };
  const { user } = setup(
    <MockedProvider>
      <table>
        <Body rows={[row]} columns={columns} columnStatus={{}} />
      </table>
    </MockedProvider>,
  );
  const cell = within(screen.getByTitle(getDisplayValue(cellValues.label)));
  const rowMenuButton = within(screen.getAllByRole("cell")[0]).getByLabelText(
    "cell dropdown",
  );
  return { user, cell, rowMenuButton };
}

it("opens the same editor from a double-click and the menu when the full key is available", async () => {
  const { user, cell } = setupGrid(tableColumns);
  await user.dblClick(cell.getByText("sample"));
  expect(cell.getByRole("textbox")).toHaveValue("sample");
  await user.click(cell.getByTitle("cancel"));
  await user.click(cell.getByLabelText("cell dropdown"));
  await user.click(cell.getByText("Edit Cell Value"));
  expect(cell.getByRole("textbox")).toHaveValue("sample");
});

it("hides edit, Make NULL and Delete row when a projection omits part of the key", async () => {
  const { user, cell, rowMenuButton } = setupGrid([id, label]);
  await user.dblClick(cell.getByText("sample"));
  expect(cell.getByText("sample")).toBeVisible();
  await user.click(cell.getByLabelText("cell dropdown"));
  expect(cell.getByText("Copy Value")).toBeInTheDocument();
  expect(cell.queryByText("Edit Cell Value")).toBeNull();
  expect(cell.queryByText("Make NULL")).toBeNull();
  await user.click(rowMenuButton);
  expect(screen.getByText("Copy row")).toBeInTheDocument();
  expect(screen.queryByText("Delete row")).toBeNull();
});

it("uses the full composite key for Make NULL and Delete row with reordered columns", async () => {
  const { user, cell, rowMenuButton } = setupGrid([id, label, tenant]);
  const variables = {
    databaseName: "db",
    tableName: "items",
    refName: "main",
    where: [
      { column: "id", type: "int", value: "42" },
      { column: "tenant", type: "int", value: "7" },
    ],
  };
  await user.click(cell.getByLabelText("cell dropdown"));
  await user.click(cell.getByText("Make NULL"));
  expect(mockMutate).toHaveBeenLastCalledWith({
    variables: {
      ...variables,
      set: [{ column: "label", value: null, type: "text" }],
    },
  });
  await user.click(rowMenuButton);
  await user.click(screen.getByText("Delete row"));
  expect(mockMutate).toHaveBeenLastCalledWith({ variables });
});

it.each([
  {
    desc: "a NOT NULL column",
    column: { ...label, constraints: [{ notNull: true }] },
    value: "sample",
  },
  { desc: "an existing NULL", column: label, value: NULL_VALUE },
])("keeps Make NULL disabled for $desc", async ({ column, value }) => {
  const { user, cell } = setupGrid([tenant, id, column], {
    ...values,
    label: value,
  });
  await user.click(cell.getByLabelText("cell dropdown"));
  expect(cell.getByText("Make NULL")).toBeDisabled();
});
