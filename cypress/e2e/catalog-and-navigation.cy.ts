describe("Catalog, Search, Filtering, and Navigation E2E (Lab 9)", () => {
  it("filters services by category, searches, sorts, and handles empty state and 404", () => {
    cy.intercept("GET", "**/api/services").as("getServices");
    cy.visit("/services");
    cy.wait("@getServices");

    cy.get("h1").should("contain.text", "Каталог послуг майстрів");
    cy.contains("Покіс газону та трави").should("be.visible");

    // Category filter: Електрика
    cy.contains("button", "Електрика").click();
    cy.contains("Монтаж та ремонт електрики").should("be.visible");
    cy.contains("Покіс газону та трави").should("not.exist");

    // Reset to all & sort by price ascending
    cy.contains("button", "Усі послуги").click();
    cy.get('select[aria-label="Сортування послуг"]').select("price-asc");

    // Search for specific service
    cy.get('input[aria-label="Пошук послуги"]').type("замків");
    cy.contains("Заміна та врізка замків").should("be.visible");
    cy.contains("Знайдено послуг: 1").should("be.visible");

    // Search for non-existent service -> empty state
    cy.get('input[aria-label="Пошук послуги"]').clear().type("неіснуюча_послуга_404");
    cy.contains("За вашим запитом нічого не знайдено").should("be.visible");

    // Clear search and navigate to booking/:serviceId
    cy.get('input[aria-label="Пошук послуги"]').clear();
    cy.contains("Покіс газону та трави")
      .parents('[data-testid^="service-card-"]')
      .within(() => {
        cy.contains("Замовити").click();
      });
    cy.url().should("include", "/booking/lawn-mowing");

    // Verify 404 handling
    cy.visit("/unknown-page-lab9");
    cy.get('[data-testid="not-found-card"]').should("be.visible");
    cy.contains("Сторінку не знайдено").should("be.visible");
  });
});
