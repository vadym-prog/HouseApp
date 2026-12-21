describe("Client End-to-End Flow: Registration, Structured Address, Booking & Isolation (Lab 9)", () => {
  before(() => {
    cy.task("backupServerData");
  });

  after(() => {
    cy.task("restoreServerData");
  });

  it("registers a new client, formats addresses, creates a booking, and isolates history per account", () => {
    const uniqueEmail = `e2e.client.${Date.now()}@gmail.com`;

    cy.intercept("POST", "**/api/auth/register").as("registerReq");
    cy.intercept("GET", "**/api/bookings").as("getBookings");
    cy.intercept("PUT", "**/api/users/profile").as("updateProfile");
    cy.intercept("POST", "**/api/bookings").as("createBooking");

    // 1. Register new client with structured address
    cy.visit("/auth");
    cy.contains("button", "Реєстрація").click();

    cy.get('input[placeholder="Іван Ковальчук"]').type("Марія Тестова");
    cy.get('input[placeholder="+380 50 123 45 67"]').type("+380509998877");
    cy.get('input[placeholder="example@gmail.com"]').type(uniqueEmail);
    cy.get('input[placeholder="Мінімум 6 символів"]').type("password123");

    cy.get('input[placeholder="Ужгород"]').clear().type("ужгород");
    cy.get('input[placeholder="Собранецька"]').type("соборна");
    cy.get('input[placeholder="14"]').type("7");
    cy.get('input[placeholder="25"]').type("12");

    cy.get('button[type="submit"]').click();
    cy.wait("@registerReq").its("response.statusCode").should("eq", 201);
    cy.wait("@getBookings");

    // 2. Verify empty history & formatted address in profile
    cy.contains("h1", "Мій профіль").should("be.visible");
    cy.contains("м. Ужгород, вул. Соборна, буд. 7, кв. 12").should("be.visible");
    cy.contains("У вас поки немає замовлень").should("be.visible");

    // 3. Add a second structured address (private house without apartment)
    cy.contains("button", "Додати адресу").click();
    cy.get('input[placeholder="Ужгород"]').last().clear().type("київ");
    cy.get('input[placeholder="Собранецька"]').last().type("садова");
    cy.get('input[placeholder="14"]').last().type("14");
    cy.contains("button", "Зберегти адресу").click();
    cy.wait("@updateProfile").its("response.statusCode").should("eq", 200);
    cy.contains("м. Київ, вул. Садова, буд. 14").should("be.visible");

    // 4. Go to /booking, verify prefilled address, and create a booking
    cy.contains("a", "Нове замовлення").click();
    cy.url().should("include", "/booking");

    cy.get('input[placeholder="Ужгород"]').should("have.value", "ужгород");
    cy.get('input[placeholder="Собранецька"]').should("have.value", "соборна");
    cy.get('input[placeholder="14"]').should("have.value", "7");
    cy.get('input[placeholder="25 (або залиште порожнім)"]').should("have.value", "12");
    cy.contains("м. Ужгород, вул. Соборна, буд. 7, кв. 12").should("be.visible");

    cy.get("select").first().select("plumbing-works");
    cy.get("#work-desc").type("Заміна змішувача на кухні (E2E)");
    cy.contains("button", "Підтвердити замовлення майстра").click();

    cy.wait("@createBooking").its("response.statusCode").should("eq", 201);
    cy.contains("Заявку успішно оформлено!").should("be.visible");

    // 5. Return to profile and verify booking appears in this client's history
    cy.visit("/auth");
    cy.wait("@getBookings");
    cy.contains("Сантехнічні роботи").should("be.visible");
    cy.contains("Заміна змішувача на кухні (E2E)").should("be.visible");
    cy.contains("Всього: 1").should("be.visible");

    // 6. Logout and login as demo client -> verify isolation (demo client does NOT see E2E booking)
    cy.contains("button", "Вийти з акаунта").click();
    cy.get('input[placeholder="example@gmail.com"]').type("client.koval@gmail.com");
    cy.get('input[placeholder="Введіть ваш пароль"]').type("password123");
    cy.get('button[type="submit"]').click();
    cy.wait("@getBookings");

    cy.contains("Олександр Коваль").should("exist");
    cy.contains("Заміна змішувача на кухні (E2E)").should("not.exist");
  });
});
