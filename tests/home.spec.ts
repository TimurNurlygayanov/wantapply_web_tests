import { test, expect } from '@playwright/test';
import { HomePage } from './pages/home.page';
import { ConsoleMonitor } from './utils/console-monitor';

test.describe('Home Page', () => {
    let homePage: HomePage;
    let consoleMonitor: ConsoleMonitor;

    test.beforeEach(async ({ page }) => {
        homePage = new HomePage(page);
        consoleMonitor = new ConsoleMonitor(page);
        await homePage.goto();
    });

    test.afterEach(async ({ page }) => {
        // Add 1 second pause between tests for stability
        await page.waitForTimeout(1000);
    });

    test('should load home page without JavaScript errors', async ({ page }) => {
        await expect(page).toHaveTitle(/wantapply/i);

        // Check for console errors
        expect(consoleMonitor.hasErrors(),
            `Page has console errors: ${consoleMonitor.getFormattedErrors()}`
        ).toBe(false);
    });

    test('should display job listings', async () => {
        const jobCount = await homePage.getJobCount();
        expect(jobCount).toBeGreaterThan(0);
    });

    test('should have search inputs visible', async () => {
        await expect(homePage.keywordInput).toBeVisible();
        await expect(homePage.locationInput).toBeVisible();
    });

    test('should have filter checkboxes', async () => {
        await expect(homePage.remoteCheckbox).toBeVisible();
        await expect(homePage.hybridCheckbox).toBeVisible();
        await expect(homePage.onsiteCheckbox).toBeVisible();
        await expect(homePage.relocationCheckbox).toBeVisible();
    });

    test('should filter jobs by Remote', async ({ page }) => {
        await homePage.toggleFilter('remote');
        await page.waitForLoadState('domcontentloaded');

        // Verify filtered results
        const validation = await homePage.verifyJobCardsAreValid();
        expect(validation.count, 'Should have at least one job after filtering').toBeGreaterThan(0);
        expect(validation.valid, `Job cards validation failed: ${validation.errors.join(', ')}`).toBe(true);

        // Verify no console errors after filtering
        expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
    });

    test('should filter jobs by Hybrid', async ({ page }) => {
        await homePage.toggleFilter('hybrid');
        await page.waitForLoadState('domcontentloaded');

        // Verify filtered results
        const validation = await homePage.verifyJobCardsAreValid();
        expect(validation.count, 'Should have at least one job after filtering').toBeGreaterThan(0);
        expect(validation.valid, `Job cards validation failed: ${validation.errors.join(', ')}`).toBe(true);

        expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
    });

    test('should filter jobs by On-site', async ({ page }) => {
        await homePage.toggleFilter('onsite');
        await page.waitForLoadState('domcontentloaded');

        // Verify filtered results
        const validation = await homePage.verifyJobCardsAreValid();
        expect(validation.count, 'Should have at least one job after filtering').toBeGreaterThan(0);
        expect(validation.valid, `Job cards validation failed: ${validation.errors.join(', ')}`).toBe(true);

        expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
    });

    test('should filter jobs by Relocation support', async ({ page }) => {
        await homePage.toggleFilter('relocation');
        await page.waitForLoadState('domcontentloaded');

        // Verify filtered results
        const validation = await homePage.verifyJobCardsAreValid();
        expect(validation.count, 'Should have at least one job after filtering').toBeGreaterThan(0);
        expect(validation.valid, `Job cards validation failed: ${validation.errors.join(', ')}`).toBe(true);

        expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
    });

    test('should search by keyword', async ({ page }) => {
        await homePage.searchByKeyword('developer');
        await page.waitForLoadState('domcontentloaded');

        expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
    });

    test('should search by location', async ({ page }) => {
        await homePage.searchByLocation('London');
        await page.waitForLoadState('domcontentloaded');

        expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
    });

    test('should combine multiple filters', async ({ page }) => {
        await homePage.toggleFilter('remote');
        await page.waitForTimeout(500);

        await homePage.searchByKeyword('engineer');
        await page.waitForLoadState('domcontentloaded');

        expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
    });

    test('should load more jobs with Show More button', async ({ page }) => {
        // Check if Show More button exists
        const showMoreVisible = await homePage.showMoreButton.isVisible().catch(() => false);

        if (showMoreVisible) {
            const initialJobCount = await homePage.getJobCount();

            await homePage.clickShowMore();
            await page.waitForLoadState('domcontentloaded');

            const newJobCount = await homePage.getJobCount();
            expect(newJobCount).toBeGreaterThanOrEqual(initialJobCount);

            expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
        } else {
            test.skip();
        }
    });

    test('should navigate to job detail from listing', async ({ page }) => {
        // Wait for navigation to job detail page
        await Promise.all([
            page.waitForURL(/.*-at-.*/),
            homePage.clickFirstJob()
        ]);

        // Verify we're on a job detail page (URL should change)
        expect(page.url()).not.toBe('https://wantapply.com/');

        expect(consoleMonitor.hasErrors(), `Console errors detected: ${consoleMonitor.getFormattedErrors()}`).toBe(false);
    });

    test('should have working navigation links', async () => {
        await expect(homePage.signInLink).toBeVisible();
        await expect(homePage.postJobLink).toBeVisible();
    });
});
