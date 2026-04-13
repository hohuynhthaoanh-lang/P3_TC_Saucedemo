// ---------------------------------------------------------------------------
// Test Data Configuration — saucedemo.com
// Add new users here; test scripts read exclusively from this file.
// ---------------------------------------------------------------------------

export interface UserCredential {
  username: string;
  password: string;
  /** Human-readable description of this account's behaviour */
  description: string;
}

// Shared password for all accounts (per spec)
const SHARED_PASSWORD = 'secret_sauce';

export const users = {
  standard: {
    username: 'standard_user',
    password: SHARED_PASSWORD,
    description: 'Fully functional account — golden-path login',
  },
  lockedOut: {
    username: 'locked_out_user',
    password: SHARED_PASSWORD,
    description: 'Account locked by admin — login must be rejected',
  },
  problem: {
    username: 'problem_user',
    password: SHARED_PASSWORD,
    description: 'Login succeeds but product images/UI may be broken',
  },
  performanceGlitch: {
    username: 'performance_glitch_user',
    password: SHARED_PASSWORD,
    description: 'Login succeeds with an artificial server-side delay',
  },
} as const satisfies Record<string, UserCredential>;

// Invalid / boundary credentials used in negative tests
export const invalidCredentials = {
  fakeUser: { username: 'fake_user',   password: SHARED_PASSWORD },
  wrongPass: { username: 'standard_user', password: 'wrong_password' },
  bothWrong: { username: 'nobody',     password: 'nothing' },
  emptyUser: { username: '',           password: SHARED_PASSWORD },
  emptyPass: { username: 'standard_user', password: '' },
  bothEmpty: { username: '',           password: '' },
  sqlInject: { username: "' OR '1'='1", password: 'anything' },
  xssPayload: { username: '<script>alert(1)</script>', password: 'x' },
} as const;

// Expected error messages (single source of truth for assertions)
export const errorMessages = {
  locked:         'Epic sadface: Sorry, this user has been locked out.',
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  mismatch:       'Epic sadface: Username and password do not match any user in this service',
} as const;

// App URLs
export const urls = {
  base:      'https://www.saucedemo.com',
  login:     'https://www.saucedemo.com/',
  inventory: 'https://www.saucedemo.com/inventory.html',
} as const;

// Timing thresholds (ms)
export const timeouts = {
  standard:          5_000,
  performanceGlitch: 15_000, // glitch user can take ~5 s extra
} as const;
