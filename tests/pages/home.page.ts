import { Page, Locator } from '@playwright/test';

export class HomePage {
    readonly page: Page;
    readonly keywordInput: Locator;
    readonly locationInput: Locator;
    readonly relocationCheckbox: Locator;
    readonly remoteCheckbox: Locator;
    readonly hybridCheckbox: Locator;
    readonly onsiteCheckbox: Locator;
    readonly showMoreButton: Locator;
    readonly jobListings: Locator;
    readonly logo: Locator;
    readonly signInLink: Locator;
    readonly postJobLink: Locator;
    readonly supportLink: Locator;

    constructor(page: Page) {
        this.page = page;

        // Search and filter elements
        this.keywordInput = page.getByPlaceholder(/keyword|search/i);
        this.locationInput = page.getByPlaceholder(/location|city/i);
        this.relocationCheckbox = page.getByLabel(/relocation/i);
        this.remoteCheckbox = page.getByLabel(/remote/i);
        this.hybridCheckbox = page.getByLabel(/hybrid/i);
        this.onsiteCheckbox = page.getByLabel(/on-site|onsite/i);

        // Job listings
        this.showMoreButton = page.getByRole('button', { name: /show more/i });
        this.jobListings = page.locator('[data-testid="job-card"], .job-card, article').first();

        // Navigation
        this.logo = page.locator('a[href="/"], img[alt*="logo" i]').first();
        this.signInLink = page.getByRole('link', { name: /sign in/i });
        this.postJobLink = page.getByRole('link', { name: /post.*job/i });
        this.supportLink = page.getByRole('link', { name: /support/i });
    }

    async goto() {
        await this.page.goto('/');
    }

    async searchByKeyword(keyword: string) {
        await this.keywordInput.fill(keyword);
        // Wait for potential debounce/search results
        await this.page.waitForTimeout(1000);
    }

    async searchByLocation(location: string) {
        await this.locationInput.fill(location);
        await this.page.waitForTimeout(1000);
    }

    async toggleFilter(filterName: 'remote' | 'hybrid' | 'onsite' | 'relocation') {
        const filterMap = {
            remote: this.remoteCheckbox,
            hybrid: this.hybridCheckbox,
            onsite: this.onsiteCheckbox,
            relocation: this.relocationCheckbox,
        };

        const checkbox = filterMap[filterName];
        await checkbox.click();
        // Wait for filter to apply and results to update
        await this.page.waitForTimeout(1500);
    }

    async clickShowMore() {
        await this.showMoreButton.click();
        await this.page.waitForTimeout(1000);
    }

    async getJobCount(): Promise<number> {
        // Try multiple selectors to find job cards
        const selectors = [
            '[data-testid="job-card"]',
            '.job-card',
            'article',
            'a[href*="/"][href*="-at-"]',
        ];

        for (const selector of selectors) {
            const count = await this.page.locator(selector).count();
            if (count > 0) {
                return count;
            }
        }

        return 0;
    }

    async clickFirstJob() {
        // Find the first job link
        const firstJobLink = this.page.locator('a[href*="/"][href*="-at-"]').first();
        await firstJobLink.click();
    }

    async verifyJobCardsAreValid(): Promise<{ count: number; valid: boolean; errors: string[] }> {
        const errors: string[] = [];

        // Get job cards
        const jobCards = this.page.locator('a[href*="/"][href*="-at-"]');
        const count = await jobCards.count();

        if (count === 0) {
            errors.push('No job cards found');
            return { count: 0, valid: false, errors };
        }

        // Check first 3 job cards for content and clickability
        const cardsToCheck = Math.min(count, 3);
        for (let i = 0; i < cardsToCheck; i++) {
            const card = jobCards.nth(i);

            // Check if card is visible
            const isVisible = await card.isVisible();
            if (!isVisible) {
                errors.push(`Job card ${i + 1} is not visible`);
                continue;
            }

            // Check if card has href (clickable)
            const href = await card.getAttribute('href');
            if (!href || href.trim() === '') {
                errors.push(`Job card ${i + 1} has no href attribute`);
            }

            // Check if card has text content (title/description)
            const textContent = await card.textContent();
            if (!textContent || textContent.trim().length < 10) {
                errors.push(`Job card ${i + 1} has insufficient text content (less than 10 characters)`);
            }
        }

        return { count, valid: errors.length === 0, errors };
    }
}
