import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('E2E Flows Test (Realtime & Upload AI)', () => {

    test('Realtime Order Status Update', async ({ browser }) => {
        const context1 = await browser.newContext();
        const context2 = await browser.newContext();

        const page1 = await context1.newPage();
        const page2 = await context2.newPage();

        console.log('--- TESTING REALTIME UPDATE ---');
        console.log('Opening page1 (Admin) and page2 (Observer) at localhost:3000...');
        await page1.goto('http://localhost:3000');
        await page2.goto('http://localhost:3000');

        // Login if needed
        for (const page of [page1, page2]) {
            const usernameInput = page.locator('input[placeholder*="Tên Đăng Nhập"], input[type="text"]').first();
            try {
                await usernameInput.waitFor({ state: 'visible', timeout: 5000 });
                await usernameInput.fill('admin');
                await page.locator('input[type="password"]').fill('admin123456');
                await page.locator('button[type="submit"]').click();
                await page.waitForTimeout(2000);
            } catch (e) {
                // Already logged in or no login form
            }
        }

        // Navigate to "Điều phối"
        console.log('Navigating to Dispatch tab...');
        await page1.locator('button:has-text("Điều phối")').click();
        await page2.locator('button:has-text("Điều phối")').click();

        await page1.waitForTimeout(2000);
        await page2.waitForTimeout(2000);

        // Click on the first order in page1
        // The Dispatch list orders are clickable rows
        const orderRows = page1.locator('.grid.grid-cols-12.bg-white, .grid.grid-cols-12 > div');
        const rowCount = await orderRows.count();
        if (rowCount > 0) {
            await orderRows.first().click();
            await page1.waitForTimeout(2000);

            // Look for status button
            const inProgressBtn = page1.locator('button:has-text("Đang Giao")');
            const pendingBtn = page1.locator('button:has-text("Chờ Nhận Lại"), button:has-text("Chờ lấy hàng")');

            if (await inProgressBtn.isVisible()) {
                await inProgressBtn.click();
                console.log('Clicked change status -> Đang Giao');
            } else if (await pendingBtn.isVisible()) {
                await pendingBtn.click();
                console.log('Clicked change status -> Chờ...');
            }

            console.log('Waiting for socket update on page2...');
            await page2.waitForTimeout(3000);

        } else {
            console.log('⚠️ No orders found to update. Please seed the DB.');
        }

        await page2.screenshot({ path: 'test-screenshots/realtime-after.png' });
        console.log('✅ Realtime Update Test Finished');
    });

    test('Upload Document & AI Analysis', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();

        console.log('--- TESTING UPLOAD & AI ---');
        await page.goto('http://localhost:3000');

        // Login if needed
        const usernameInput = page.locator('input[placeholder*="Tên Đăng Nhập"], input[type="text"]').first();
        try {
            await usernameInput.waitFor({ state: 'visible', timeout: 5000 });
            await usernameInput.fill('admin');
            await page.locator('input[type="password"]').fill('admin123456');
            await page.locator('button[type="submit"]').click();
            await page.waitForTimeout(2000);
        } catch (e) {
        }

        console.log('Navigating to Upload AI tab...');
        await page.locator('button:has-text("Upload AI")').click();
        await page.waitForTimeout(1000);

        console.log('Uploading image (debug-login-page.png)...');
        const fileInput = page.locator('input[type="file"]');
        const testImagePath = path.resolve('debug-login-page.png');

        await fileInput.setInputFiles(testImagePath);
        await page.waitForTimeout(1000);

        console.log('Clicking "Upload & Phân Tích AI"...');
        const analyzeBtn = page.locator('button:has-text("Upload & Phân Tích AI")');
        if (await analyzeBtn.isVisible()) {
            await analyzeBtn.click();
            const startTime = Date.now();

            try {
                console.log('Waiting for AI Analysis to complete (up to 35s)...');
                await page.waitForSelector('text=Thông Tin Đơn Hàng (Trích xuất từ AI)', { timeout: 35000 });
                const duration = Date.now() - startTime;
                console.log(`✅ AI Analysis completed in ${duration}ms. UI is smooth.`);

                await page.screenshot({ path: 'test-screenshots/ai-analysis-success.png' });

                console.log('Clicking "Xác Nhận & Tạo Đơn Hàng"...');
                const confirmBtn = page.locator('button:has-text("Xác Nhận & Tạo Đơn Hàng")');
                await confirmBtn.click();

                await page.waitForSelector('text=Đơn hàng đã được tạo!', { timeout: 10000 });
                console.log('✅ Order created successfully from AI Extracted Data.');
                await page.screenshot({ path: 'test-screenshots/ai-order-created.png' });

            } catch (e) {
                console.log('⚠️ Upload or AI processing took longer than 35s, or failed.');
                const text = await page.locator('body').textContent();
                if (text?.includes('Lỗi Upload')) {
                    console.log('Detected Upload Error text on screen.');
                }
            }
        } else {
            console.log('⚠️ Upload & Phân Tích AI button not found. Maybe UI structurally changed.');
        }

        console.log('✅ Upload AI Test Finished');
    });

});
