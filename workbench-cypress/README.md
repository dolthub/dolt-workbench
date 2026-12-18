# Workbench Cypress

End-to-end testing suite for the Dolt Workbench application using Cypress.
.

## Prerequisites

- Node.js and Yarn
- A running instance of Dolt Workbench (typically on `http://localhost:3002`)

## Installation

```bash
yarn install
```

## Configuration

The tests are configured to run against `http://localhost:3002` by default. This can be overridden using Cypress configuration options.

### Environment Variables

- `WORKBENCH_CONNECTION_URL`: Connection URL for the workbench instance. This should be the `automated-testing/us-jails` deployment on the Hosted Dolt development site. Ask Taylor for the connection URL, which can go in ` cypress.env.json` file if running the tests from your computer.
- `CYPRESS_LOCAL`: Set to `true` when running tests against a local development server

## Running Tests

### Interactive Mode (Local Development)

```bash
yarn cy-open-local
```

Opens the Cypress Test Runner for interactive test development and debugging.

### Headless Mode (Local Development)

```bash
yarn cy-run-local
```

Runs all tests in headless mode against the local development server.

### CI Mode

```bash
yarn cy-chrome
```

Runs tests in Chrome browser for continuous integration.

## Troubleshooting

- Ensure the Dolt Workbench server is running on the expected port
- Check that all dependencies are installed with `yarn install`
- For local development, use the `-local` script variants

### Desktop resizing regression

In an empty disposable Dolt database on branch `main`, run
`dolt sql < /path/to/workbench-cypress/cypress/fixtures/column-resize.sql`.
Start its SQL server with TLS enabled for the Cypress connection helper, then start
the workbench frontend and GraphQL server. Set
`CYPRESS_WORKBENCH_CONNECTION_URL` to the disposable server's MySQL URL and
`CYPRESS_RESIZE_TEST_DATABASE` to the database name. From `workbench-cypress/`, run
`corepack yarn cy-run-local --spec cypress/e2e/database/columnResize.spec.ts`.
The fixture test saves before and after screenshots of the procedure result.
When the fixture database name is unset, the read-only SQL result tests use the
suite’s standard `us-jails` connection and the fixture test skips.
