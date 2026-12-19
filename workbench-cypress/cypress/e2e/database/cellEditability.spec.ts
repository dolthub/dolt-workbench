describe("Cell editability", () => {
  const firstValue = "[data-cy=desktop-db-data-table-row-0-col-0] > span";
  const queryPage = "/database/us-jails/query/main";

  it("opens the editor for a table cell", () => {
    cy.visitPage("/database/us-jails/data/main/incidents");
    cy.get(firstValue).dblclick();
    cy.get(
      "[data-cy=desktop-db-data-table-row-0-col-0-edit-input-cancel]",
    ).click();
    cy.contains("Read-only results").should("not.exist");
  });

  it("keeps a double-clicked SQL result visible", () => {
    cy.visitPage(`${queryPage}?q=${encodeURIComponent("SELECT 10 AS value")}`);
    cy.contains("Read-only results").should("be.visible");
    cy.get(firstValue).dblclick();
    cy.get(firstValue).should("be.visible").and("have.text", "10");
  });

  it("marks stored procedure results as read-only", () => {
    const sql = "CALL DOLT_VERIFY_CONSTRAINTS('--output-only', 'incidents')";
    cy.visitPage(`${queryPage}?q=${encodeURIComponent(sql)}`);
    cy.get("[data-cy=desktop-db-data-table-column-violations]").should(
      "be.visible",
    );
    cy.contains("Read-only results").should("be.visible");
  });
});
