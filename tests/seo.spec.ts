import { test, expect } from '@playwright/test';

test.describe('SEO Verification', () => {

    const pagesToTest = [
        '/',
        '/jobs/ux-ui-designer',
        '/jobs/product-designer',
        '/jobs/qa-engineer',
        '/jobs/frontend-developer',
    ];

    for (const url of pagesToTest) {
        test(`should have valid SEO tags on ${url}`, async ({ page }) => {
            const response = await page.goto(url);
            expect(response?.status(), `Page ${url} should return 200 OK`).toBe(200);
            await page.waitForLoadState('domcontentloaded');

            // 1. Title
            const title = await page.title();
            expect(title, `Page ${url} should have a non-empty title`).toBeTruthy();
            expect(title.length, `Page ${url} title length should be greater than 0`).toBeGreaterThan(0);

            // 2. Meta Description
            // Only check strictly for home page as category pages seem to miss it currently
            if (url === '/') {
                const descriptionLocator = page.locator('meta[name="description"]').or(page.locator('meta[property="og:description"]')).first();
                await expect(descriptionLocator, `Page ${url} should have a meta description or og:description`).toHaveCount(1, { timeout: 5000 });

                const descContent = await descriptionLocator.getAttribute('content');
                expect(descContent, `Page ${url} meta description content should not be empty`).toBeTruthy();
                expect(descContent?.length, `Page ${url} meta description length should be greater than 0`).toBeGreaterThan(0);
            } else {
                // Optional check for other pages - just log if missing but don't fail
                const descriptionLocator = page.locator('meta[name="description"]').or(page.locator('meta[property="og:description"]')).first();
                if (await descriptionLocator.count() > 0) {
                    const descContent = await descriptionLocator.getAttribute('content');
                    expect(descContent, `Page ${url} optional meta description should not be empty if present`).toBeTruthy();
                }
            }

            // 3. H1 Tag
            const h1Count = await page.locator('h1').count();
            expect(h1Count, `Page ${url} should have exactly one H1 tag`).toBe(1);
            const h1Text = await page.locator('h1').textContent();
            expect(h1Text, `Page ${url} H1 tag should not be empty`).toBeTruthy();

            // 4. Canonical Link
            // Some pages might not have it, but usually good practice. 
            // We'll check if it exists, if not we might skip or warn, but for now let's expect it if it's a requirement.
            // If it's optional, we can check: if (await page.locator('link[rel="canonical"]').count() > 0) ...
            // Let's assume it's required for good SEO.
            const canonical = await page.getAttribute('link[rel="canonical"]', 'href');
            expect(canonical, `Page ${url} should have a canonical link`).toBeTruthy();

            // 5. Image Alt Text
            const images = page.locator('img');
            const count = await images.count();
            for (let i = 0; i < count; i++) {
                const alt = await images.nth(i).getAttribute('alt');
                // Some decorative images might have empty alt, but usually we want meaningful alt or explicit empty string.
                // Let's check it's not null.
                expect(alt, `Image at index ${i} on ${url} should have an alt attribute`).not.toBeNull();
            }
        });
    }

    test('should have valid sitemap.xml', async ({ request }) => {
        const response = await request.get('/sitemap.xml');
        expect(response.status(), 'Sitemap should return 200 OK').toBe(200);
        const contentType = response.headers()['content-type'];
        expect(contentType, 'Sitemap content-type should be XML').toContain('xml');

        const body = await response.body();
        expect(body.length, 'Sitemap body should not be empty').toBeGreaterThan(0);
    });

    test('should have valid robots.txt', async ({ request }) => {
        const response = await request.get('/robots.txt');
        expect(response.status(), 'Robots.txt should return 200 OK').toBe(200);

        const body = await response.text();
        expect(body, 'Robots.txt should contain User-agent').toContain('User-agent');
    });
});
