describe("Master Workflow E2E: Specialty Profile, Filtering & Accepting Bookings (Lab 9)", () => {
  before(() => {
    cy.task("backupServerData");
  });

  after(() => {
    cy.task("restoreServerData");
  });

  it("logs in as Master, filters requests by specialty vs all, accepts a booking, and persists after reload", () => {
    cy.intercept("POST", "**/api/auth/login").as("loginReq");
    cy.intercept("GET", "**/api/bookings").as("getBookings");
    cy.intercept("PATCH", "**/api/bookings/*/accept").as("acceptBooking");

    cy.visit("/auth");
    cy.get('input[placeholder="example@gmail.com"]').type("master.plumbing@gmail.com");
    cy.get('input[placeholder="Введіть ваш пароль"]').type("password123");
    cy.get('button[type="submit"]').click();

    cy.wait("@loginReq").its("response.statusCode").should("eq", 200);
    cy.wait("@getBookings");

    // Verify Master cabinet UI (no saved addresses block, specialty selector present)
    cy.contains("Кабінет майстра").should("be.visible");
    cy.contains("Збережені адреси").should("not.exist");
    cy.contains("label", "Спеціальність / профіль робіт")
      .parent()
      .find("select")
      .should("have.value", "plumbing");

    // Default tab: "За моєю спеціальністю" -> plumbing booking visible, electric not visible
    cy.contains("Сантехнічні роботи").should("be.visible");
    cy.contains("Монтаж та ремонт електрики").should("not.exist");

    // Switch to "Усі заявки" -> electric booking becomes visible
    cy.contains('[role="tab"]', "Усі заявки").click();
    cy.contains("Монтаж та ремонт електрики").should("be.visible");

    // Switch back to specialty and accept the pending plumbing booking
    cy.contains('[role="tab"]', "За моєю спеціальністю").click();
    cy.contains("button", "Прийняти заявку").first().click();

    cy.wait("@acceptBooking").its("response.statusCode").should("eq", 200);
    cy.contains("Прийнято вами").should("be.visible");

    // Reload page and confirm persistence from Express backend
    cy.reload();
    cy.wait("@getBookings");
    cy.contains("Прийнято вами").should("be.visible");
  });
});
