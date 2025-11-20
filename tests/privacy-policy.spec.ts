import { test, expect } from '@playwright/test';
import { ConsoleMonitor } from './utils/console-monitor';

test.describe('Privacy Policy Page', () => {
    let consoleMonitor: ConsoleMonitor;

    test.beforeEach(async ({ page }) => {
        consoleMonitor = new ConsoleMonitor(page);
    });

    test('should load privacy policy page without errors', async ({ page }) => {
        await page.goto('/privacy-policy');
        await page.waitForLoadState('domcontentloaded');

        expect(consoleMonitor.hasErrors(),
            `Privacy policy page has console errors: ${consoleMonitor.getFormattedErrors()}`
        ).toBe(false);
    });

    test('should display privacy policy content', async ({ page }) => {
        await page.goto('/privacy-policy');
        await page.waitForLoadState('domcontentloaded');

        // Check for content
        const textContent = await page.textContent('body');
        expect(textContent).toBeTruthy();
        expect(textContent!.length).toBeGreaterThan(100);
    });

    test('should have proper page title', async ({ page }) => {
        await page.goto('/privacy-policy');
        await page.waitForLoadState('domcontentloaded');

        const title = await page.title();
        expect(title.toLowerCase()).toContain('privacy');
    });
});
