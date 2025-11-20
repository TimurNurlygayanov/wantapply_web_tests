import { Page, ConsoleMessage } from '@playwright/test';

export interface ConsoleError {
    type: string;
    text: string;
    location?: string;
}

export class ConsoleMonitor {
    private errors: ConsoleError[] = [];
    private warnings: ConsoleError[] = [];
    private page: Page;

    constructor(page: Page) {
        this.page = page;
        this.setupListeners();
    }

    private setupListeners() {
        this.page.on('console', (msg: ConsoleMessage) => {
            const type = msg.type();
            const text = msg.text();
            const location = msg.location();

            if (type === 'error') {
                // Ignore React hydration errors which are known and non-critical for these tests
                if (text.includes('Minified React error #418') || text.includes('Minified React error #423')) {
                    return;
                }

                this.errors.push({
                    type,
                    text,
                    location: `${location.url}:${location.lineNumber}:${location.columnNumber}`,
                });
            } else if (type === 'warning') {
                this.warnings.push({
                    type,
                    text,
                    location: `${location.url}:${location.lineNumber}:${location.columnNumber}`,
                });
            }
        });

        this.page.on('pageerror', (error) => {
            this.errors.push({
                type: 'pageerror',
                text: error.message,
                location: error.stack,
            });
        });
    }

    getErrors(): ConsoleError[] {
        return this.errors;
    }

    getWarnings(): ConsoleError[] {
        return this.warnings;
    }

    hasErrors(): boolean {
        return this.errors.length > 0;
    }

    clearErrors() {
        this.errors = [];
    }

    clearWarnings() {
        this.warnings = [];
    }

    reset() {
        this.clearErrors();
        this.clearWarnings();
    }

    /**
     * Get a formatted string of all errors for logging
     */
    getFormattedErrors(): string {
        if (this.errors.length === 0) {
            return 'No errors';
        }

        return this.errors.map((error, index) => {
            return `\n  Error ${index + 1}:\n    Type: ${error.type}\n    Message: ${error.text}\n    Location: ${error.location || 'unknown'}`;
        }).join('\n');
    }
}
