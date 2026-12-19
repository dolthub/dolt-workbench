import {
  ForeignKeysForDataTableFragment,
  RowForDataTableFragment,
} from "@gen/graphql-types";
import { canEditCell, ReferencedColumn, getForeignKeyMap } from "./utils";

describe("canEditCell", () => {
  const id = { name: "id", type: "int", isPrimaryKey: true };
  const tenant = { ...id, name: "tenant" };
  const label = { name: "label", type: "text", isPrimaryKey: false };
  const schema = [tenant, id, label];

  it("allows projecting away a non-key column but requires every part of a composite key", () => {
    expect(canEditCell("items", true, [id, tenant], schema)).toBe(true);
    expect(canEditCell("items", true, [id, label], schema)).toBe(false);
  });

  it("requires a known target table with a primary key", () => {
    expect(canEditCell(undefined, true, schema, schema)).toBe(false);
    expect(canEditCell("items", true, schema, undefined)).toBe(false);
    expect(canEditCell("items", true, [label], [label])).toBe(false);
  });

  it("honors the write setting and editable system table list", () => {
    expect(canEditCell("items", false, schema, schema)).toBe(false);
    expect(canEditCell("dolt_log", true, schema, schema)).toBe(false);
    expect(canEditCell("dolt_docs", true, schema, schema)).toBe(true);
  });
});

const row: RowForDataTableFragment = {
  columnValues: [{ displayValue: "4" }, { displayValue: "0" }],
};
const employeeIdFk: ForeignKeysForDataTableFragment = {
  tableName: "table",
  columnName: "employee_id",
  foreignKeyColumn: [{ referencedColumnName: "id", referrerColumnIndex: 0 }],
  referencedTableName: "employees",
};
const teamIdFk: ForeignKeysForDataTableFragment = {
  tableName: "table",
  columnName: "team_id",
  foreignKeyColumn: [{ referencedColumnName: "id", referrerColumnIndex: 0 }],
  referencedTableName: "teams",
};

const fkTests: Array<{
  desc: string;
  fks: ForeignKeysForDataTableFragment[] | undefined;
  cidx: number;
  colName: string;
  row: RowForDataTableFragment;
  expected: Record<string, ReferencedColumn[]>;
}> = [
  {
    fks: undefined,
    row,
    expected: {},
    cidx: 0,
    colName: "employee_id",
    desc: "undefined fks",
  },
  {
    fks: [employeeIdFk],
    row,
    expected: { employees: [{ columnName: "id", columnValue: "4" }] },
    cidx: 0,
    colName: "employee_id",
    desc: "one fk",
  },
  {
    fks: [employeeIdFk, teamIdFk],
    row,
    expected: { employees: [{ columnName: "id", columnValue: "4" }] },
    cidx: 0,
    colName: "employee_id",
    desc: "two fks, first column",
  },
  {
    fks: [employeeIdFk, teamIdFk],
    row,
    expected: { teams: [{ columnName: "id", columnValue: "0" }] },
    cidx: 1,
    colName: "team_id",
    desc: "two fks, second column",
  },
  {
    fks: [
      employeeIdFk,
      {
        tableName: "table",
        columnName: "employee_id",
        foreignKeyColumn: [
          { referencedColumnName: "id", referrerColumnIndex: 0 },
        ],
        referencedTableName: "employees_la",
      },
    ],
    row,
    expected: {
      employees: [{ columnName: "id", columnValue: "4" }],
      employees_la: [{ columnName: "id", columnValue: "4" }],
    },
    cidx: 0,
    colName: "employee_id",
    desc: "two fks, one column",
  },
];

describe("test foreign key utils", () => {
  fkTests.forEach(test => {
    it(test.desc, () => {
      expect(
        getForeignKeyMap(test.fks, test.row, test.cidx, test.colName),
      ).toEqual(test.expected);
    });
  });
});
