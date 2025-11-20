import { test, expect } from '@playwright/test';
import { HomePage } from './pages/home.page';

test.describe('Filter Stability', () => {
    let homePage: HomePage;

    test.beforeEach(async ({ page }) => {
        homePage = new HomePage(page);
        await homePage.goto();
    });

    test('should keep job descriptions visible after toggling filters', async ({ page }) => {
        test.fixme(true, 'Bug reproduced: Job cards disappear/become invisible after toggling filters');

        // 1. Initial state check
        await expect(async () => {
            const count = await homePage.getJobCount();
            expect(count).toBeGreaterThan(0);
        }).toPass();

        // Helper to check if descriptions are visible/not empty
        // We assume "description" means the text content of the job card is not just the title
        const checkDescriptions = async (stepName: string) => {
            // Wait for at least one job card to be visible
            // Use the same selectors as HomePage.getJobCount
            const jobCards = page.locator('[data-testid="job-card"], .job-card, article, a[href*="/"][href*="-at-"]');

            // Debug: take screenshot if we fail to see cards
            try {
                await expect(jobCards.first()).toBeVisible({ timeout: 10000 });
            } catch (e) {
                await page.screenshot({ path: `debug-${stepName.replace(/\s+/g, '-')}.png` });
                throw e;
            }

            const count = await jobCards.count();
            expect(count, `Job count should be > 0 after ${stepName}`).toBeGreaterThan(0);

            for (let i = 0; i < Math.min(count, 5); i++) { // Check first 5 cards
                const card = jobCards.nth(i);
                const text = await card.textContent();
                // The user says descriptions become "blank". 
                // We'll check that the card has substantial text content (e.g. > 20 chars) 
                // or check for specific elements if we knew the structure.
                // For now, checking text length is a good proxy for "not blank".
                expect(text?.length, `Job card ${i} should have text content after ${stepName}`).toBeGreaterThan(20);

                // If there's a specific description element, we could check that too.
                // Let's assume there's some text that shouldn't disappear.
            }
        };

        await checkDescriptions('initial load');

        // 2. Apply "Relocation support"
        await homePage.toggleFilter('relocation');
        await page.waitForLoadState('domcontentloaded'); // Use domcontentloaded for stability
        // We don't strictly check count here as it might be 0 if no jobs match, 
        // but let's assume there are some or we can't verify the bug.

        // 3. Remove "Relocation support"
        await homePage.toggleFilter('relocation');
        await page.waitForLoadState('domcontentloaded');
        await checkDescriptions('removing relocation filter');

        // 4. Apply "Remote"
        await homePage.toggleFilter('remote');
        await page.waitForLoadState('domcontentloaded');

        // 5. Remove "Remote"
        await homePage.toggleFilter('remote');
        await page.waitForLoadState('domcontentloaded');

        // 6. Final check - this is where the user says it fails
        await checkDescriptions('removing remote filter');
    });
});
