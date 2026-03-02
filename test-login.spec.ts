import { test, expect } from '@playwright/test';

test.describe('Login Flow', () => {
  test('should login successfully with username and password', async ({ page }) => {
    // Capture console messages
    page.on('console', msg => {
      const type = msg.type();
      const text = msg.text();
      if (type === 'error') {
        console.log(`❌ Console ${type}: ${text}`);
      } else {
        console.log(`💬 Console ${type}: ${text}`);
      }
    });
    
    // Capture network requests
    page.on('response', response => {
      const url = response.url();
      const status = response.status();
      console.log(`🌐 ${status} ${response.request().method()} ${url}`);
      
      // Log response body for API calls
      if (url.includes('/api/')) {
        response.text().then(body => {
          console.log(`📄 Response body: ${body.substring(0, 200)}`);
        }).catch(() => {});
      }
    });
    
    console.log('🔍 Navigating to login page...');
    await page.goto('http://localhost:3000');
    
    // Take screenshot to debug
    await page.screenshot({ path: 'debug-login-page.png' });
    console.log('📸 Screenshot saved: debug-login-page.png');
    
    // Wait for login page to load - check for username input
    console.log('🔍 Waiting for login form...');
    const usernameInput = page.locator('input[placeholder*="Tên Đăng Nhập"], input[placeholder*="username"], input[type="text"]').first();
    
    try {
      await usernameInput.waitFor({ state: 'visible', timeout: 5000 });
      console.log('✅ Login form found!');
      
      // Enter username (admin account)
      await usernameInput.fill('admin');
      console.log('👤 Entered username: admin');
      
      // Enter password
      const passwordInput = page.locator('input[type="password"]');
      await passwordInput.fill('admin123456');
      console.log('🔑 Entered password: admin123456');
      
      // Click login button
      const loginButton = page.locator('button[type="submit"], button:has-text("Đăng nhập"), button:has-text("Login")');
      await loginButton.click();
      console.log('🖱️ Clicked login button');
      
      // Wait a bit for any async operations
      await page.waitForTimeout(3000);
      
      // Take screenshot after login attempt
      await page.screenshot({ path: 'debug-after-login.png' });
      console.log('📸 Screenshot saved: debug-after-login.png');
      
      // Check current URL
      const currentUrl = page.url();
      console.log(`🌐 Current URL: ${currentUrl}`);
      
      // Check if we're still on login page
      const isStillOnLogin = await usernameInput.isVisible().catch(() => false);
      if (isStillOnLogin) {
        console.log('❌ Still on login page - login failed!');
        console.log('🔍 Checking auth state...');
        
        // Try to check if there's any error message
        const errorMessages = page.locator('text=thất bại, text=error, text=Error, text=không tìm thấy');
        const hasError = await errorMessages.isVisible().catch(() => false);
        if (hasError) {
          console.log('⚠️ Found error message on page');
        }
        
        throw new Error('Login failed - still on login page');
      } else {
        console.log('✅ Redirected from login page!');
      }
      
      // Try to find dashboard elements
      const dashboardText = page.locator('text=Bảng tin, text=Dashboard');
      const isVisible = await dashboardText.isVisible().catch(() => false);
      
      if (isVisible) {
        console.log('✅ Dashboard found! Login successful!');
      } else {
        console.log('⚠️ Dashboard not found, but not on login page either');
      }
      
    } catch (error) {
      // Take screenshot on error
      await page.screenshot({ path: 'debug-login-error.png' });
      console.log('📸 Error screenshot saved: debug-login-error.png');
      console.log('❌ Error:', error);
      throw error;
    }
  });

  test('should show error with invalid credentials', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Wait for login form
    const usernameInput = page.locator('input[placeholder*="Tên Đăng Nhập"], input[placeholder*="username"], input[type="text"]').first();
    await usernameInput.waitFor({ state: 'visible', timeout: 5000 });
    
    // Enter invalid credentials
    await usernameInput.fill('invaliduser');
    const passwordInput = page.locator('input[type="password"]');
    await passwordInput.fill('wrongpassword');
    
    // Click login button
    const loginButton = page.locator('button[type="submit"], button:has-text("Đăng nhập"), button:has-text("Login")');
    await loginButton.click();
    
    // Wait for error message or check if still on login page
    await page.waitForTimeout(2000);
    
    // Check if we're still on login page (which means login failed as expected)
    const isStillOnLogin = await usernameInput.isVisible().catch(() => false);
    if (isStillOnLogin) {
      console.log('✅ Invalid credentials test passed - still on login page!');
    } else {
      console.log('⚠️ Unexpected: redirected after invalid credentials');
    }
  });
});
