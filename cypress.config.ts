import fs from "fs";
import path from "path";
import { defineConfig } from "cypress";

const USERS_PATH = path.resolve("server/data/users.json");
const BOOKINGS_PATH = path.resolve("server/data/bookings.json");

let backupUsers: string | null = null;
let backupBookings: string | null = null;

export default defineConfig({
  screenshotsFolder: "docs/screenshots/cypress",
  trashAssetsBeforeRuns: false,
  e2e: {
    baseUrl: "http://localhost:5173",
    supportFile: "cypress/support/e2e.ts",
    specPattern: "cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",
    video: false,
    screenshotOnRunFailure: false,
    env: {
      apiUrl: "http://localhost:5000/api",
    },
    setupNodeEvents(on) {
      on("task", {
        backupServerData() {
          if (backupUsers === null && fs.existsSync(USERS_PATH)) {
            backupUsers = fs.readFileSync(USERS_PATH, "utf-8");
          }
          if (backupBookings === null && fs.existsSync(BOOKINGS_PATH)) {
            backupBookings = fs.readFileSync(BOOKINGS_PATH, "utf-8");
          }
          return null;
        },
        restoreServerData() {
          if (backupUsers !== null) {
            fs.writeFileSync(USERS_PATH, backupUsers, "utf-8");
          }
          if (backupBookings !== null) {
            fs.writeFileSync(BOOKINGS_PATH, backupBookings, "utf-8");
          }
          return null;
        },
      });
    },
  },
  component: {
    devServer: {
      framework: "react",
      bundler: "vite",
    },
    supportFile: "cypress/support/component.ts",
    specPattern: "src/**/*.cy.{js,jsx,ts,tsx}",
    video: false,
    screenshotOnRunFailure: false,
  },
});
