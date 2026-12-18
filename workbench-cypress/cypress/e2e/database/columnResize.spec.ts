const database = Cypress.env("RESIZE_TEST_DATABASE") as string | undefined;
const pathHeader = "[data-cy=desktop-db-data-table-column-path]";
const valueHeader = "[data-cy=desktop-db-data-table-column-value]";
const pathHandle = `${pathHeader} [role=separator]`;
const panelHandle = '[role=separator][aria-label="Resize left panel"]';
const cell = (row: number, column: number) =>
  `[data-cy=desktop-db-data-table-row-${row}-col-${column}]`;

function drag(selector: string, delta: number) {
  // Native mouse events exercise pointer capture after leaving the handle.
  cy.get(selector).click({ scrollBehavior: "nearest" });
  cy.get(selector).then(async elements => {
    const $handle = elements[0];
    const rect = $handle.getBoundingClientRect();
    const iframe =
      globalThis.window.top?.document.querySelector<HTMLIFrameElement>(
        "iframe.aut-iframe",
      );
    if (!iframe) throw new Error("Expected Cypress application iframe");
    const frame = iframe.getBoundingClientRect();
    const scale = frame.width / iframe.offsetWidth;
    const x = frame.left + (rect.left + rect.width / 2) * scale;
    const y = frame.top + (rect.top + rect.height / 2) * scale;
    const mouse = async (type: string, offset: number, buttons: number) =>
      Cypress.automation("remote:debugger:protocol", {
        command: "Input.dispatchMouseEvent",
        params: {
          type,
          x: x + offset * scale,
          y,
          button: "left",
          buttons,
          clickCount: 1,
        },
      });
    await mouse("mouseMoved", 0, 0);
    await mouse("mousePressed", 0, 1);
    await mouse("mouseMoved", delta, 1);
    await mouse("mouseReleased", delta, 0);
  });
}

function checkPaths(fit: boolean) {
  ["0001", "0002"].forEach((suffix, index) => {
    cy.get(`${cell(index, 0)} > span`).should(elements => {
      const $text = elements[0];
      expect($text.textContent).to.match(new RegExp(`${suffix}$`));
      const range = $text.ownerDocument.createRange();
      range.selectNodeContents($text);
      const end = range.getBoundingClientRect().right;
      const limit = $text.getBoundingClientRect().right;
      expect(
        end <= limit + 1,
        `suffix ${suffix} fits inside its cell`,
      ).to.equal(fit);
    });
  });
}

function checkColumnResize(screenshots = false) {
  cy.get(pathHeader).then(elements => {
    const header = elements[0];
    const start = header.getBoundingClientRect().width;
    const neighbor = elements.next()[0].getBoundingClientRect().width;
    let requests = 0;
    cy.intercept("POST", "**/graphql", req => {
      if (
        /^mutation\b/i.test(req.body.query.trim()) ||
        /SqlSelectForSqlDataTable|RowsForDataTable/.test(req.body.operationName)
      ) {
        requests += 1;
      }
    });
    drag(pathHandle, 240);
    cy.get(pathHeader).should(elements => {
      const h = elements[0];
      const bounds = h.getBoundingClientRect();
      expect(bounds.width).to.be.closeTo(start + 240, 1);
      const doc = h.ownerDocument;
      const body = Cypress.$(cell(0, 0), doc)[0].getBoundingClientRect();
      expect(body.width).to.be.closeTo(bounds.width, 1);
      const adjacent = Cypress.$(valueHeader, doc)[0].getBoundingClientRect();
      expect(adjacent.width).to.be.closeTo(neighbor, 1);
      expect(adjacent.left).to.be.closeTo(body.right, 1);
      expect(
        Cypress.$(cell(1, 1), doc)[0].getBoundingClientRect().left,
      ).to.be.closeTo(adjacent.left, 1);
    });
    checkPaths(true);
    drag(pathHandle, -320);
    checkPaths(false);
    cy.get(pathHandle).focus().trigger("keydown", { key: "ArrowRight" });
    cy.get(pathHandle).should(
      "have.attr",
      "aria-valuenow",
      String(Math.round(start - 64)),
    );
    cy.then(() => {
      expect(requests, "data requests while resizing").to.equal(0);
    });
    if (screenshots) {
      drag(pathHandle, 320);
      checkPaths(true);
      cy.screenshot("procedure-after-resize", { capture: "viewport" });
      // Returning to desktop opens a fresh grid at its automatic widths.
      cy.viewport(800, 700);
      cy.get("[data-cy=mobile-db-data-table]").should("be.visible");
      cy.viewport(1440, 900);
      cy.get(pathHeader).should("be.visible");
      cy.screenshot("procedure-before-resize", { capture: "viewport" });
    }
  });
}

(database ? describe : describe.skip)(
  "Desktop resizing with a disposable Dolt database",
  () => {
    it("resizes the sidebar, table columns, and stored procedure result columns", () => {
      cy.viewport(1440, 900);
      cy.visitPage(`/database/${database}/data/main/resize_demo`);
      cy.get(panelHandle).then(elements => {
        const start = elements.parent()[0].getBoundingClientRect().width;
        drag(panelHandle, 80);
        cy.get(panelHandle).should(
          "have.attr",
          "aria-valuenow",
          String(Math.round(start + 80)),
        );
        cy.get("[data-cy=left-nav-toggle-icon]").click();
        cy.get(panelHandle).should("not.exist");
        cy.get("[data-cy=left-nav-toggle-icon]").click();
        cy.get(panelHandle).should(
          "have.attr",
          "aria-valuenow",
          String(Math.round(start + 80)),
        );
        drag(panelHandle, -80);
      });
      checkColumnResize();
      const cellMenu = "[data-cy=desktop-db-data-table-row-0-col-0-dropdown]";
      cy.get(cellMenu).click({ force: true });
      cy.contains("button", "Expand Cell").click();
      cy.get(`${cell(0, 0)} > span`).should(
        "have.css",
        "white-space",
        "pre-wrap",
      );
      cy.get(`${cell(1, 0)} > span`).should(
        "have.css",
        "white-space",
        "nowrap",
      );
      cy.get(cellMenu).click({ force: true });
      cy.contains("button", "Collapse Cell").click();
      cy.get(`${cell(0, 0)} > span`).should(
        "have.css",
        "white-space",
        "nowrap",
      );
      cy.get(cell(0, 1)).find("span").first().dblclick();
      cy.get(`${cell(0, 1)} input`).should("have.value", "10");
      cy.get(
        "[data-cy=desktop-db-data-table-row-0-col-1-edit-input-cancel]",
      ).click();
      cy.get(pathHandle)
        .invoke("attr", "aria-valuenow")
        .then(width => {
          cy.get("[data-cy=desktop-db-data-table-column-path-dropdown]").click({
            force: true,
          });
          cy.contains("button", /^(Expand|Collapse) Column$/).should(
            "not.exist",
          );
          cy.get(
            "[data-cy=desktop-db-data-table-column-path-dropdown-sort-Z-A]",
          ).click();
          cy.get(cell(0, 1)).should("contain.text", "20");
          cy.get(pathHandle).should("have.attr", "aria-valuenow", width);
        });
      cy.get(pathHandle).focus().type("{rightarrow}".repeat(32), { delay: 0 });
      cy.viewport(1100, 800);
      cy.get("#main-content").scrollTo("right");
      cy.get(valueHeader).should(elements => {
        const h = elements[0];
        const viewport = elements.closest("main")[0].getBoundingClientRect();
        const bounds = h.getBoundingClientRect();
        expect(bounds.right).to.be.at.most(viewport.right);
        expect(bounds.left).to.be.at.least(viewport.left);
      });
      cy.viewport(800, 700);
      cy.get("[data-cy=mobile-db-data-table]").should("be.visible");
      cy.get(pathHandle).should("not.exist");
      cy.get(panelHandle).should("not.exist");
      cy.viewport(1440, 900);
      cy.get(
        `${pathHeader} [data-cy=desktop-db-data-table-column-path-dropdown]`,
      ).click({ force: true });
      cy.contains("button", "Hide column").click();
      cy.get(pathHeader).should("not.exist");
      cy.get(valueHeader).should("be.visible");

      cy.get("[data-cy=sql-editor-collapsed]").click();
      cy.get("#AceEditor textarea").type("{selectall}CALL resize_results();", {
        force: true,
      });
      // Ace publishes the edited query after a 100 ms debounce.
      cy.wait(150); // eslint-disable-line cypress/no-unnecessary-waiting
      cy.get("[data-cy=run-query-button]").click();
      cy.location("pathname", { timeout: 15000 }).should("include", "/query/");
      cy.get(pathHeader).should("be.visible");
      cy.get(`${pathHeader} [data-cy$="-dropdown"]`).should("not.exist");
      checkColumnResize(true);
    });
  },
);

describe("Editable table column widths", () => {
  it("fits existing and pending row editors inside a narrowed column", () => {
    const table = "[data-cy=desktop-db-data-table]";
    const header = `${table} th:nth-child(2)`;
    const handle = `${header} [role=separator]`;
    const tablePage = database
      ? `/database/${database}/data/main/resize_demo`
      : "/database/us-jails/data/main/incidents";
    cy.visitPage(tablePage);
    cy.get(handle).then(elements => {
      const width = elements.parent()[0].getBoundingClientRect().width;
      cy.get(handle)
        .focus()
        .type("{leftarrow}".repeat(Math.ceil(width / 16)), { delay: 0 });
    });
    cy.get(handle).should("have.attr", "aria-valuenow", "80");

    const checkEditorFits = (selector: string) => {
      cy.get(selector).should(elements => {
        const td = elements[0];
        const bounds = td.getBoundingClientRect();
        expect(bounds.width).to.be.greaterThan(80);
        expect(bounds.width).to.equal(
          Cypress.$(header, td.ownerDocument)[0].getBoundingClientRect().width,
        );
        const controls = td.querySelectorAll("input, textarea, button");
        expect(controls.length).to.be.greaterThan(0);
        controls.forEach(control => {
          const rect = control.getBoundingClientRect();
          expect(rect.left).to.be.at.least(bounds.left);
          expect(rect.right).to.be.at.most(bounds.right);
        });
      });
    };
    cy.get(cell(0, 1)).then(elements => {
      const neighbor = elements[0].getBoundingClientRect().width;
      cy.get(`${cell(0, 0)} > span`).dblclick();
      checkEditorFits(cell(0, 0));
      cy.get(cell(0, 1)).should(elements => {
        expect(elements[0].getBoundingClientRect().width).to.be.closeTo(
          neighbor,
          1,
        );
      });
    });
    cy.get(`${cell(0, 0)} button[title=cancel]`).click();
    cy.get(handle).should("have.attr", "aria-valuenow", "80");
    cy.get(`${table} th:first-child button`).click();
    checkEditorFits(`${table} tbody tr:first-child td:nth-child(2)`);
  });
});

describe("SQL result column widths", () => {
  const queryPage = `/database/${database ?? "us-jails"}/query/main`;
  it("keeps a resized SQL column aligned when the next page of rows loads", () => {
    const sql =
      'WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n < 110) SELECT n AS `page / "row"` FROM seq';
    cy.visitPage(`${queryPage}?q=${encodeURIComponent(sql)}`);
    const header = "[data-cy=desktop-db-data-table] th:nth-child(2)";
    cy.get("#AceViewer .ace_line")
      .first()
      .should("contain.text", "WITH RECURSIVE");
    cy.get(cell(49, 0)).should("contain.text", "50");
    cy.get(cell(50, 0)).should("not.exist");
    cy.get(header).then(elements => {
      const start = elements[0].getBoundingClientRect().width;
      cy.get(`${header} [role=separator]`)
        .focus()
        .trigger("keydown", { key: "ArrowRight" });
      cy.get(header).should(elements => {
        expect(elements[0].getBoundingClientRect().width).to.be.closeTo(
          start + 16,
          1,
        );
      });
      cy.get("#main-content").scrollTo("bottom", { duration: 200 });
      cy.get(cell(50, 0)).should(elements => {
        expect(elements[0].textContent).to.contain("51");
        expect(elements[0].getBoundingClientRect().width).to.be.closeTo(
          start + 16,
          1,
        );
      });
    });
  });

  it("sizes duplicate labels independently", () => {
    // The SQL driver keys rows by name. Supply duplicate result metadata to
    // exercise the grid while keeping the two real values distinguishable.
    cy.intercept("POST", "**/graphql", req => {
      if (req.body.operationName === "SqlSelectForSqlDataTable") {
        req.continue(res => {
          const columns = res.body.data.sqlSelect.columns;
          columns[1].name = columns[0].name;
        });
      }
    });
    cy.visitPage(
      `${queryPage}?q=${encodeURIComponent("SELECT 1 AS sample_a, 2 AS sample_b")}`,
    );
    const handles = '[role=separator][aria-label="Resize sample_a column"]';
    cy.get(handles).should("have.length", 2);
    cy.get(handles).then(elements => {
      const first = elements.eq(0).parent()[0].getBoundingClientRect().width;
      const second = elements.eq(1).parent()[0].getBoundingClientRect().width;
      cy.get(handles).eq(1).focus().trigger("keydown", { key: "ArrowRight" });
      cy.get(cell(0, 1)).should(elements => {
        expect(elements[0].getBoundingClientRect().width).to.be.closeTo(
          second + 16,
          1,
        );
      });
      cy.get(cell(0, 0)).should(elements => {
        expect(elements[0].getBoundingClientRect().width).to.equal(first);
      });
    });
  });
});
