import { test, expect } from '@playwright/test';

test.describe('Manual Login Test', () => {
  test('login and check console', async ({ page, context }) => {
    // Enable console logging
    page.on('console', msg => {
      const type = msg.type();
      const text = msg.text();
      console.log(`[${type.toUpperCase()}] ${text}`);
    });

    // Enable network logging
    page.on('response', response => {
      const url = response.url();
      const status = response.status();
      const method = response.request().method();
      if (status >= 400) {
        console.log(`❌ ${status} ${method} ${url}`);
      } else {
        console.log(`✅ ${status} ${method} ${url}`);
      }
    });

    console.log('🔍 Navigating to http://localhost:3000...');
    await page.goto('http://localhost:3000');
    
    console.log('📸 Taking screenshot of login page...');
    await page.screenshot({ path: 'test-screenshots/login-page.png' });
    
    // Wait for login form
    console.log('⏳ Waiting for login form...');
    const usernameInput = page.locator('input[placeholder*="Tên Đăng Nhập"], input[type="text"]').first();
    await usernameInput.waitFor({ state: 'visible', timeout: 10000 });
    console.log('✅ Login form found!');
    
    // Fill username
    console.log('✍️  Entering username: admin');
    await usernameInput.fill('admin');
    
    // Fill password
    const passwordInput = page.locator('input[type="password"]');
    console.log('✍️  Entering password: admin123456');
    await passwordInput.fill('admin123456');
    
    // Take screenshot before login
    await page.screenshot({ path: 'test-screenshots/before-login.png' });
    
    // Click login button
    console.log('🖱️  Clicking login button...');
    const loginButton = page.locator('button[type="submit"]').first();
    await loginButton.click();
    
    // Wait for navigation or response
    console.log('⏳ Waiting for login response...');
    await page.waitForTimeout(5000);
    
    // Take screenshot after login
    await page.screenshot({ path: 'test-screenshots/after-login.png' });
    
    // Check current URL
    const currentUrl = page.url();
    console.log(`🌐 Current URL: ${currentUrl}`);
    
    // Check if still on login page
    const stillOnLogin = await usernameInput.isVisible().catch(() => false);
    if (stillOnLogin) {
      console.log('❌ Still on login page - login failed!');
    } else {
      console.log('✅ Successfully redirected from login page!');
    }
    
    // Check for dashboard or other elements
    const dashboardElement = page.locator('text=Bảng tin, text=Dashboard, text=orders, text=Orders').first();
    const dashboardVisible = await dashboardElement.isVisible().catch(() => false);
    
    if (dashboardVisible) {
      console.log('✅ Dashboard found! Login successful!');
    } else {
      console.log('⚠️ Dashboard not found, checking page content...');
      const pageContent = await page.content();
      console.log('📄 Page content length:', pageContent.length);
    }
    
    console.log('✅ Test completed! Check screenshots in test-screenshots/ folder');
  });
});
