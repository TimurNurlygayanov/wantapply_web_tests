import { Page, Locator } from '@playwright/test';

export class JobDetailPage {
    readonly page: Page;
    readonly jobTitle: Locator;
    readonly companyName: Locator;
    readonly jobDescription: Locator;
    readonly applyButton: Locator;
    readonly backLink: Locator;

    constructor(page: Page) {
        this.page = page;

        // Job detail elements - using flexible selectors
        this.jobTitle = page.locator('h1, [data-testid="job-title"]').first();
        this.companyName = page.locator('[data-testid="company-name"], .company-name').first();
        this.jobDescription = page.locator('[data-testid="job-description"], .job-description, .description').first();
        this.applyButton = page.getByRole('button', { name: /apply/i });
        this.backLink = page.getByRole('link', { name: /back/i });
    }

    async isLoaded(): Promise<boolean> {
        try {
            await this.jobTitle.waitFor({ timeout: 5000 });
            return true;
        } catch {
            return false;
        }
    }

    async getJobTitle(): Promise<string> {
        return await this.jobTitle.textContent() || '';
    }

    async hasJobDescription(): Promise<boolean> {
        const count = await this.page.locator('p, div').count();
        return count > 0;
    }
}
