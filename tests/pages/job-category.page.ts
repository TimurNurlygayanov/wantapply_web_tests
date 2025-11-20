import { Page, Locator } from '@playwright/test';

export class JobCategoryPage {
    readonly page: Page;
    readonly categoryTitle: Locator;
    readonly jobListings: Locator;

    constructor(page: Page) {
        this.page = page;

        this.categoryTitle = page.locator('h1, [data-testid="category-title"]').first();
        this.jobListings = page.locator('a[href*="/"][href*="-at-"]');
    }

    async goto(category: string) {
        await this.page.goto(`/jobs/${category}`);
    }

    async getJobCount(): Promise<number> {
        return await this.jobListings.count();
    }

    async hasJobs(): Promise<boolean> {
        return (await this.getJobCount()) > 0;
    }
}
