import { type Page, type Locator, expect } from '@playwright/test';
import { urls } from '../config/user.config';

// ---------------------------------------------------------------------------
// LoginPage — Page Object Model
// Encapsulates all interactions with the Sauce Demo login screen.
// ---------------------------------------------------------------------------
export class LoginPage {
  readonly page: Page;

  // Locators — prefer accessible roles; fall back to stable data-test attrs
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton:   Locator;
  readonly errorMessage:  Locator;
  readonly errorCloseBtn: Locator;

  constructor(page: Page) {
    this.page = page;

    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton   = page.locator('[data-test="login-button"]');
    this.errorMessage  = page.locator('[data-test="error"]');
    this.errorCloseBtn = page.locator('[data-test="error"] button.error-button');
  }

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  async goto(): Promise<void> {
    await this.page.goto(urls.login);
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  async fillUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  async fillPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async clickLogin(): Promise<void> {
    await this.loginButton.click();
  }

  async pressEnterOnPassword(): Promise<void> {
    await this.passwordInput.press('Enter');
  }

  async dismissError(): Promise<void> {
    await this.errorCloseBtn.click();
  }

  /**
   * High-level helper: fill credentials and submit the form.
   * @param username - value to type into username field (empty string = leave blank)
   * @param password - value to type into password field (empty string = leave blank)
   */
  async login(username: string, password: string): Promise<void> {
    await this.fillUsername(username);
    await this.fillPassword(password);
    await this.clickLogin();
  }

  /**
   * Fill credentials then submit via the Enter key instead of the button.
   */
  async loginViaEnterKey(username: string, password: string): Promise<void> {
    await this.fillUsername(username);
    await this.fillPassword(password);
    await this.pressEnterOnPassword();
  }

  // ---------------------------------------------------------------------------
  // Assertions (encapsulated for reuse across specs)
  // ---------------------------------------------------------------------------

  async expectOnInventoryPage(): Promise<void> {
    await expect(this.page).toHaveURL(urls.inventory);
  }

  async expectOnLoginPage(): Promise<void> {
    await expect(this.page).toHaveURL(urls.login);
  }

  async expectErrorVisible(message: string): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toContainText(message);
  }

  async expectErrorHidden(): Promise<void> {
    await expect(this.errorMessage).toBeHidden();
  }

  async expectInputHasErrorClass(input: Locator): Promise<void> {
    await expect(input).toHaveClass(/error/);
  }

  async expectPasswordFieldMasked(): Promise<void> {
    await expect(this.passwordInput).toHaveAttribute('type', 'password');
  }

  async expectPlaceholders(): Promise<void> {
    await expect(this.usernameInput).toHaveAttribute('placeholder', 'Username');
    await expect(this.passwordInput).toHaveAttribute('placeholder', 'Password');
  }
}
