describe("Cell editability", () => {
  const firstValue = "[data-cy=desktop-db-data-table-row-0-col-0] > span";

  it("opens the editor for a table cell", () => {
    cy.visitPage("/database/us-jails/data/main/incidents");
    cy.get(firstValue).dblclick();
    cy.get(
      "[data-cy=desktop-db-data-table-row-0-col-0-edit-input-cancel]",
    ).click();
  });

  it("keeps a double-clicked SQL result visible", () => {
    cy.visitPage(
      `/database/us-jails/query/main?q=${encodeURIComponent("SELECT 10 AS value")}`,
    );
    cy.get(firstValue).dblclick();
    cy.get(firstValue).should("be.visible").and("have.text", "10");
  });
});
