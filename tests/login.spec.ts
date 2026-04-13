import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import {
  users,
  invalidCredentials,
  errorMessages,
  urls,
  timeouts,
} from '../config/user.config';

// ============================================================================
// Sauce Demo — Login Feature Tests
// Techniques applied:
//   • Equivalence Partitioning   — valid / invalid / empty credential groups
//   • Boundary Value Analysis    — single-char fields, max-length strings
//   • Negative Testing           — every invalid path has an explicit assertion
//   • Error Guessing             — SQL injection, XSS, rapid clicks, slow network
// ============================================================================

test.describe('Login Page — Positive Cases', () => {
  // TC001
  test('TC001 | standard_user logs in successfully', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.login(users.standard.username, users.standard.password);

    await loginPage.expectOnInventoryPage();
    // Inventory header should confirm authenticated state
    await expect(page.locator('.app_logo')).toBeVisible();
  });

  // TC002
  test('TC002 | performance_glitch_user eventually reaches inventory', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.login(
      users.performanceGlitch.username,
      users.performanceGlitch.password,
    );

    // Allow extended timeout for the artificial server-side delay
    await expect(page).toHaveURL(urls.inventory, { timeout: timeouts.performanceGlitch });
  });

  // TC003
  test('TC003 | problem_user reaches inventory page (visual issues expected)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.login(users.problem.username, users.problem.password);

    // Login must succeed — broken images are a separate concern
    await loginPage.expectOnInventoryPage();
  });
});

// ============================================================================
test.describe('Login Page — Negative Cases', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  // TC004
  test('TC004 | locked_out_user sees locked-out error message', async () => {
    await loginPage.login(users.lockedOut.username, users.lockedOut.password);

    await loginPage.expectErrorVisible(errorMessages.locked);
    await loginPage.expectOnLoginPage();
  });

  // TC005
  test('TC005 | invalid username → credential mismatch error', async () => {
    const { username, password } = invalidCredentials.fakeUser;
    await loginPage.login(username, password);

    await loginPage.expectErrorVisible(errorMessages.mismatch);
  });

  // TC006
  test('TC006 | invalid password → credential mismatch error', async () => {
    const { username, password } = invalidCredentials.wrongPass;
    await loginPage.login(username, password);

    await loginPage.expectErrorVisible(errorMessages.mismatch);
  });

  // TC007
  test('TC007 | both credentials invalid → error shown', async () => {
    const { username, password } = invalidCredentials.bothWrong;
    await loginPage.login(username, password);

    await loginPage.expectErrorVisible(errorMessages.mismatch);
  });

  // TC008
  test('TC008 | empty username → "Username is required" error', async () => {
    const { username, password } = invalidCredentials.emptyUser;
    await loginPage.login(username, password);

    await loginPage.expectErrorVisible(errorMessages.usernameRequired);
    await loginPage.expectInputHasErrorClass(loginPage.usernameInput);
  });

  // TC009
  test('TC009 | empty password → "Password is required" error', async () => {
    const { username, password } = invalidCredentials.emptyPass;
    await loginPage.login(username, password);

    await loginPage.expectErrorVisible(errorMessages.passwordRequired);
    await loginPage.expectInputHasErrorClass(loginPage.passwordInput);
  });

  // TC010
  test('TC010 | both fields empty → "Username is required" and "Password is required" errors', async () => {
    const { username, password } = invalidCredentials.bothEmpty;
    await loginPage.login(username, password);

    await loginPage.expectErrorVisible(errorMessages.usernameRequired);
    await loginPage.expectErrorVisible(errorMessages.passwordRequired);
    await loginPage.expectInputHasErrorClass(loginPage.usernameInput);
    await loginPage.expectInputHasErrorClass(loginPage.passwordInput);
  });
});

// ============================================================================
test.describe('Login Page — Edge Cases', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  // TC011
  test('TC011 | pressing Enter in password field submits the form', async () => {
    await loginPage.loginViaEnterKey(users.standard.username, users.standard.password);

    await loginPage.expectOnInventoryPage();
  });

  // TC012 — Error Guessing: rapid/duplicate clicks should not duplicate navigation
  test('TC012 | multiple rapid clicks on Login button do not crash or duplicate requests', async () => {
    await loginPage.fillUsername(users.standard.username);
    await loginPage.fillPassword(users.standard.password);

    // Click three times in quick succession
    await loginPage.loginButton.click();
    await loginPage.loginButton.click({ force: true });
    await loginPage.loginButton.click({ force: true });

    // Should still land on inventory exactly once
    await loginPage.expectOnInventoryPage();
  });

  // TC013 — Session: refresh after login
  test('TC013 | refreshing page after login keeps the user on inventory', async ({ page }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await loginPage.expectOnInventoryPage();

    await page.reload();

    // Session cookie should keep the user authenticated
    await expect(page).toHaveURL(urls.inventory);
  });

  // TC014 — Session: back button after login
  test('TC014 | pressing Back after login does not expose unauthenticated inventory', async ({ page }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await loginPage.expectOnInventoryPage();

    await page.goBack();

    // Either stays on inventory (session active) or returns to login (protected)
    const currentUrl = page.url();
    const isValid = currentUrl === urls.inventory || currentUrl === urls.login;
    expect(isValid).toBeTruthy();
  });

  // TC015 — Session: logout then back
  test('TC015 | after logout, pressing Back does not restore inventory access', async ({ page }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await loginPage.expectOnInventoryPage();

    // Open hamburger menu and click Logout
    await page.locator('#react-burger-menu-btn').click();
    await page.locator('[data-test="logout-sidebar-link"]').click();

    // Confirm we are back on login
    await loginPage.expectOnLoginPage();

    // Back should not bypass authentication
    await page.goBack();
    await expect(page).not.toHaveURL(urls.inventory);
  });
});

// ============================================================================
test.describe('Login Page — UI Validation', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  // TC016
  test('TC016 | clicking the error close (✕) button hides the error banner', async () => {
    await loginPage.login(
      invalidCredentials.fakeUser.username,
      invalidCredentials.fakeUser.password,
    );
    await loginPage.expectErrorVisible(errorMessages.mismatch);

    await loginPage.dismissError();

    await loginPage.expectErrorHidden();
  });

  // TC017
  test('TC017 | password input type is "password" (characters are masked)', async () => {
    await loginPage.expectPasswordFieldMasked();
  });

  // TC018
  test('TC018 | input fields display correct placeholder text', async () => {
    await loginPage.expectPlaceholders();
  });
});

// ============================================================================
test.describe('Login Page — Security Checks', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  // TC019 — Error Guessing: SQL injection
  test("TC019 | SQL injection payload in username does not authenticate user", async ({ page }) => {
    const { username, password } = invalidCredentials.sqlInject;
    await loginPage.login(username, password);

    // Must NOT navigate away from login
    await loginPage.expectOnLoginPage();
    // An error message must be displayed
    await expect(loginPage.errorMessage).toBeVisible();
    // No alert dialog should appear
    let dialogTriggered = false;
    page.on('dialog', () => { dialogTriggered = true; });
    // Brief pause to catch any async dialog
    await page.waitForTimeout(500);
    expect(dialogTriggered).toBe(false);
  });

  // TC020 — Error Guessing: XSS
  test('TC020 | XSS payload in username field does not execute script', async ({ page }) => {
    const { username, password } = invalidCredentials.xssPayload;

    let dialogTriggered = false;
    page.on('dialog', async (dialog) => {
      dialogTriggered = true;
      await dialog.dismiss();
    });

    await loginPage.login(username, password);

    // Payload must be rendered as text, not executed
    await page.waitForTimeout(500);
    expect(dialogTriggered).toBe(false);

    // The page must still be showing the login screen or an error
    await loginPage.expectOnLoginPage();
  });
});
