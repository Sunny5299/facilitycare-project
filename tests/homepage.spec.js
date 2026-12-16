import { test, expect } from '@playwright/test';

test('Homepage should return HTTP 200', async ({ page }) => {
    const response = await page.goto('/');

    expect(response.status()).toBe(200);
});

test('Homepage should display successfully', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('body')).toBeVisible();
});

test('LocalStorage should work correctly', async ({ page }) => {
    await page.goto('/');

    await page.evaluate(() => {
        localStorage.setItem('testKey', 'testValue');
    });

    const value = await page.evaluate(() => {
        return localStorage.getItem('testKey');
    });

    expect(value).toBe('testValue');
});