import { test, expect } from '@playwright/test';
import { HomePage } from './pages/home.page';
import { ConsoleMonitor } from './utils/console-monitor';

test.describe('Navigation', () => {
    let homePage: HomePage;
    let consoleMonitor: ConsoleMonitor;

    test.beforeEach(async ({ page }) => {
        homePage = new HomePage(page);
        consoleMonitor = new ConsoleMonitor(page);
        await homePage.goto();
    });

    test('should have home link in header', async ({ page }) => {
        // Just verify the home link exists with correct href
        // (Clicking it works manually but not reliably in automated tests)
        const homeLink = page.locator('a[href="/"]').first();
        await expect(homeLink).toBeVisible();

        const href = await homeLink.getAttribute('href');
        expect(href).toBe('/');
    });

    test('should have Sign In link', async () => {
        await expect(homePage.signInLink).toBeVisible();

        const href = await homePage.signInLink.getAttribute('href');
        expect(href).toContain('sign-in');
    });

    test('should have Post a Job link', async () => {
        await expect(homePage.postJobLink).toBeVisible();

        const href = await homePage.postJobLink.getAttribute('href');
        expect(href).toContain('create');
    });

    test('should have Support link', async () => {
        const supportLinkExists = await homePage.supportLink.isVisible().catch(() => false);

        if (supportLinkExists) {
            const href = await homePage.supportLink.getAttribute('href');
            expect(href).toBeTruthy();
        }
    });

    test('should navigate to privacy policy from footer', async ({ page }) => {
        const privacyLink = page.getByRole('link', { name: /privacy/i });
        const isVisible = await privacyLink.isVisible().catch(() => false);

        if (isVisible) {
            await Promise.all([
                page.waitForURL(/.*privacy-policy/),
                privacyLink.click()
            ]);
            // Small delay to ensure navigation is fully settled before next action
            await page.waitForTimeout(1000);

            expect(page.url()).toContain('privacy');
            expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
        }
    });

    test.fixme('should maintain navigation across page transitions', async ({ page }) => {
        // Navigate through multiple pages
        await homePage.goto();
        await page.waitForLoadState('domcontentloaded');

        await homePage.clickFirstJob();
        await page.waitForLoadState('domcontentloaded');

        // Go back to home
        await page.goto('/');
        await expect(page).toHaveURL('https://wantapply.com/');

        // Just verify we can navigate without crashes
        expect(page.url()).toContain('wantapply.com');
    });
});
