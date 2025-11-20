# WantApply Web Tests

Comprehensive Playwright test suite for [wantapply.com](https://wantapply.com/) covering all public pages and functionality.

**📊 [View Latest Test Report](playwright-report/index.html)** - Open this file in your browser to see detailed test execution results, including all test cases, timings, screenshots, and videos of failures.

## Known Issues Found

During test development, we discovered the following bugs on the production website:

1. **Filter Stability Bug** ([`tests/filter-stability.spec.ts`](tests/filter-stability.spec.ts))
   - **Issue**: Job cards disappear/become invisible after toggling filters (Relocation support → Remote)
   - **Status**: Test marked as `fixme` to document the bug
   - **Impact**: Users may see empty results when applying/removing multiple filters

2. **Navigation Interruption** ([`tests/navigation.spec.ts`](tests/navigation.spec.ts))
   - **Issue**: Navigation to home page is interrupted by automatic redirects in Firefox/Webkit
   - **Status**: Test marked as `fixme` due to browser-specific instability
   - **Impact**: May affect user experience in certain browsers

3. **Console Errors on Multiple Job Pages** ([`tests/job-details.spec.ts`](tests/job-details.spec.ts))
   - **Issue**: React hydration errors (#418) appear when rapidly loading multiple job detail pages
   - **Status**: Test marked as `fixme` to avoid false positives
   - **Impact**: Minor - does not affect user experience but indicates potential optimization opportunity

## Features

- ✅ TypeScript-based tests with full type safety
- ✅ Multi-browser testing (Chromium, Firefox, WebKit)
- ✅ JavaScript console error monitoring
- ✅ Page Object Model pattern for maintainability
- ✅ Comprehensive coverage of public pages
- ✅ HTML test reports with screenshots on failure
- ✅ SEO verification (meta tags, sitemap, robots.txt)
- ✅ Filter validation (job count, content, clickability)

## Test Coverage

### Pages Tested
- **Home Page**: Search, filters (Remote/Hybrid/On-site/Relocation), job listings, pagination, filter validation
- **Job Detail Pages**: Content display, navigation, multiple job pages
- **Job Category Pages**: Category filtering, navigation between categories, 404 handling
- **Privacy Policy**: Page load and content verification
- **Navigation**: Main menu, footer links, page transitions
- **SEO Verification**: Meta tags, titles, descriptions, canonical links, sitemap, robots.txt

### What's NOT Tested
- Login/authentication flows
- Job posting functionality
- Job application functionality

## Prerequisites

- Node.js 18+ 
- npm or yarn

## Installation

```bash
npm install
```

This will install:
- `@playwright/test` - Playwright testing framework
- `typescript` - TypeScript compiler
- `@types/node` - Node.js type definitions

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in headed mode (see browser)
```bash
npm run test:headed
```

### Run tests in debug mode
```bash
npm run test:debug
```

### Run tests in UI mode (interactive)
```bash
npm run test:ui
```

### Run tests in specific browser
```bash
npm run test:chromium
npm run test:firefox
npm run test:webkit
```

### View test report
```bash
npm run test:report
```

## Project Structure

```
wantapply_web_tests/
├── tests/
│   ├── pages/                    # Page Object Models
│   │   ├── home.page.ts
│   │   ├── job-detail.page.ts
│   │   └── job-category.page.ts
│   ├── utils/                    # Test utilities
│   │   └── console-monitor.ts    # JS error monitoring
│   ├── home.spec.ts              # Home page tests
│   ├── job-details.spec.ts       # Job detail page tests
│   ├── job-categories.spec.ts    # Category page tests
│   ├── privacy-policy.spec.ts    # Privacy policy tests
│   ├── navigation.spec.ts        # Navigation tests
│   ├── seo.spec.ts               # SEO verification tests
│   └── filter-stability.spec.ts  # Filter bug reproduction (fixme)
├── playwright.config.ts          # Playwright configuration
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Dependencies and scripts
```

## Test Scenarios

### Home Page Tests
- Page loads without JavaScript errors
- Job listings are displayed
- Search inputs are visible
- Filter checkboxes work (Remote, Hybrid, On-site, Relocation)
- **Filter validation**: Each filter verifies job count > 0, card content (title/description), and clickability
- Keyword search functionality
- Location search functionality
- Combined filters
- "Show More" pagination
- Navigation to job details

### Job Detail Tests
- Job detail pages load without errors
- Job title is displayed
- Job content is present
- Multiple job pages load correctly
- Valid HTML structure

### Category Page Tests
- Category pages load for: UX/UI Designer, Product Designer, QA Engineer, Frontend Developer
- Jobs are displayed in categories
- Navigation between categories works
- 404 handling for non-existent categories

### Privacy Policy Tests
- Page loads without errors
- Content is displayed
- Proper page title

### Navigation Tests
- Logo navigation to home
- Sign In link is present
- Post a Job link is present
- Support link (if present)
- Privacy policy footer link
- Page transitions maintain navigation

### SEO Verification Tests
- Meta tags (title, description, og:description)
- H1 tags (presence and uniqueness)
- Canonical links
- Image alt attributes
- Sitemap.xml availability
- Robots.txt availability

## JavaScript Error Monitoring

All tests include automatic JavaScript console error monitoring using the `ConsoleMonitor` utility. Tests will fail if:
- Console errors are detected
- Page errors occur
- Uncaught exceptions happen

Note: React hydration errors (#418, #423) are filtered out as they are known and non-critical.

## CI/CD Integration

The test suite is configured for CI/CD environments:
- Runs tests sequentially (1 worker) for stability
- Retries failed tests 2 times in CI
- Captures screenshots and videos on failure
- Generates HTML reports

### Example GitHub Actions

```yaml
name: Playwright Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - name: Install dependencies
        run: npm ci
      - name: Install Playwright browsers
        run: npx playwright install --with-deps
      - name: Run tests
        run: npm test
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

## Troubleshooting

### Tests are failing with timeout errors
- Increase timeout in `playwright.config.ts`
- Check your internet connection
- The website might be slow or down

### Console errors are detected but seem benign
- Review the error in the test output
- Update `ConsoleMonitor` to filter expected errors if needed

### Selectors are not finding elements
- The website structure may have changed
- Update page object models in `tests/pages/`
- Use Playwright Inspector: `npm run test:debug`

## Contributing

When adding new tests:
1. Create page objects in `tests/pages/` for new pages
2. Add test specs in `tests/`
3. Include console error monitoring
4. Follow existing patterns and naming conventions
5. Run tests locally before committing

## License

MIT
