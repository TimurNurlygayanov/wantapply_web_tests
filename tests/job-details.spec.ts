import { test, expect } from '@playwright/test';
import { HomePage } from './pages/home.page';
import { JobDetailPage } from './pages/job-detail.page';
import { ConsoleMonitor } from './utils/console-monitor';

test.describe('Job Detail Pages', () => {
    let consoleMonitor: ConsoleMonitor;

    test.beforeEach(async ({ page }) => {
        consoleMonitor = new ConsoleMonitor(page);
    });

    test('should load job detail page without errors', async ({ page }) => {
        // Navigate to home and click first job
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.clickFirstJob();

        await page.waitForLoadState('domcontentloaded');

        const jobDetailPage = new JobDetailPage(page);
        const isLoaded = await jobDetailPage.isLoaded();

        expect(isLoaded).toBe(true);
        expect(consoleMonitor.hasErrors(),
            `Page has console errors: ${consoleMonitor.getFormattedErrors()}`
        ).toBe(false);
    });

    test('should display job title', async ({ page }) => {
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.clickFirstJob();

        await page.waitForLoadState('domcontentloaded');

        const jobDetailPage = new JobDetailPage(page);
        const jobTitle = await jobDetailPage.getJobTitle();

        expect(jobTitle.length).toBeGreaterThan(0);
    });

    test('should display job content', async ({ page }) => {
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.clickFirstJob();

        await page.waitForLoadState('domcontentloaded');

        const jobDetailPage = new JobDetailPage(page);
        const hasDescription = await jobDetailPage.hasJobDescription();

        expect(hasDescription).toBe(true);
    });

    test.fixme('should load multiple job detail pages without errors', async ({ page }) => {
        const homePage = new HomePage(page);
        await homePage.goto();
        await page.waitForLoadState('domcontentloaded');

        // Get hrefs first, then navigate to them
        const jobLinks = await page.locator('a[href*="/"][href*="-at-"]').all();
        const hrefs: string[] = [];

        for (let i = 0; i < Math.min(3, jobLinks.length); i++) {
            const href = await jobLinks[i].getAttribute('href');
            if (href && !href.includes('sign-in') && !href.includes('create')) {
                hrefs.push(href);
            }
        }

        // Now navigate to each href
        for (const href of hrefs) {
            consoleMonitor.reset();

            const response = await page.goto(href);

            // Skip if page doesn't exist
            if (response && response.status() === 404) {
                continue;
            }

            // Wait for page content to load
            await page.waitForLoadState('domcontentloaded');
            await expect(page.locator('h1')).toBeVisible();

            expect(consoleMonitor.hasErrors(),
                `Job page ${href} has console errors: ${consoleMonitor.getFormattedErrors()}`
            ).toBe(false);
        }
    });
    test('should have valid page structure', async ({ page }) => {
        const homePage = new HomePage(page);
        await homePage.goto();
        await homePage.clickFirstJob();

        await page.waitForLoadState('domcontentloaded');

        // Check for basic HTML structure
        const hasH1 = await page.locator('h1').count() > 0;
        expect(hasH1).toBe(true);
    });
});
