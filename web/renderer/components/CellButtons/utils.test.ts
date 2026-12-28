import {
  ForeignKeysForDataTableFragment,
  RowForDataTableFragment,
} from "@gen/graphql-types";
import {
  getCellEditability,
  ReferencedColumn,
  getForeignKeyMap,
  toPKWhereClauses,
} from "./utils";

describe("toPKWhereClauses", () => {
  it("uses each key column's own value when keys are not the first columns", () => {
    const cols = [
      { name: "label", type: "text", isPrimaryKey: false },
      { name: "store_id", type: "int", isPrimaryKey: true },
      { name: "sku", type: "int", isPrimaryKey: true },
    ];
    const keyRow = {
      columnValues: [
        { displayValue: "first" },
        { displayValue: "1" },
        { displayValue: "100" },
      ],
    };
    expect(toPKWhereClauses(keyRow, cols)).toEqual([
      { column: "store_id", value: "1", type: "int" },
      { column: "sku", value: "100", type: "int" },
    ]);
  });
});

describe("getCellEditability", () => {
  const id = { name: "id", type: "int", isPrimaryKey: true };
  const tenant = { ...id, name: "tenant" };
  const label = { name: "label", type: "text", isPrimaryKey: false };
  const schema = [tenant, id, label];

  it("allows projecting away a non-key column but requires every part of a composite key", () => {
    expect(getCellEditability("items", true, [id, tenant], schema)).toBe(
      "editable",
    );
    expect(getCellEditability("items", true, [id, label], schema)).toBe(
      "hiddenPrimaryKey",
    );
  });

  it("requires a known target table with a primary key", () => {
    expect(getCellEditability(undefined, true, schema, schema)).toBe(
      "unavailable",
    );
    expect(getCellEditability("items", true, schema, undefined)).toBe(
      "unavailable",
    );
    expect(getCellEditability("items", true, [label], [label])).toBe(
      "keylessTable",
    );
  });

  it("honors the write setting and editable system table list", () => {
    expect(getCellEditability("items", false, schema, schema)).toBe(
      "unavailable",
    );
    expect(getCellEditability("dolt_log", true, schema, schema)).toBe(
      "protectedSystemTable",
    );
    expect(getCellEditability("dolt_docs", true, schema, schema)).toBe(
      "editable",
    );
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
