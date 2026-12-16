describe("Gmail Validation E2E (Lab 9)", () => {
  beforeEach(() => {
    cy.visit("/auth");
  });

  it("blocks login with non-@gmail.com email and shows Ukrainian validation error", () => {
    cy.get('input[placeholder="example@gmail.com"]').type("user@ukr.net");
    cy.get('input[placeholder="Введіть ваш пароль"]').type("password123");
    cy.get('button[type="submit"]').click();

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "@gmail.com");
    cy.url().should("include", "/auth");
  });

  it("blocks registration with non-@gmail.com email on AuthPage", () => {
    cy.contains("button", "Реєстрація").click();

    cy.get('input[placeholder="Іван Ковальчук"]').type("Тест Користувач");
    cy.get('input[placeholder="+380 50 123 45 67"]').type("+380501234567");
    cy.get('input[placeholder="example@gmail.com"]').type("test@yahoo.com");
    cy.get('input[placeholder="Мінімум 6 символів"]').type("password123");
    cy.get('button[type="submit"]').click();

    cy.get('[role="alert"]')
      .should("be.visible")
      .and("contain.text", "@gmail.com");
  });

  it("blocks non-@gmail.com email in Header AuthModal", () => {
    cy.visit("/");
    cy.get("#header-login-btn").click();
    cy.get('[role="dialog"]').should("be.visible");

    cy.get('[role="dialog"] input[placeholder="example@gmail.com"]').type("bad@meta.ua");
    cy.get('[role="dialog"] input[placeholder="••••••••"]').type("password123");
    cy.get('[role="dialog"] button[type="submit"]').click();

    cy.get('[role="dialog"] [role="alert"]')
      .should("be.visible")
      .and("contain.text", "@gmail.com");
  });
});
