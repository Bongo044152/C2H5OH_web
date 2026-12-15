import { test as base, expect, type Page } from '@playwright/test'
import { STORAGE_KEY } from '../../src/services/storage'
import type { Project } from '../../src/types/project'

export { expect, STORAGE_KEY }
export const test = base.extend<{ browserErrors: void }>({
  browserErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      page.on('dialog', (d) => d.accept())
      await use()
      expect(errors, '瀏覽器錯誤').toEqual([])
    },
    { auto: true },
  ],
})
export const next = (page: Page) =>
  page.getByRole('button', { name: '下一步', exact: true }).click()
export function nav(page: Page, name: string) {
  return page
    .getByRole('navigation', { name: '主要導覽' })
    .getByRole('link', { name, exact: true })
    .click()
}
export const readSaved = (page: Page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null') as Project | null,
    STORAGE_KEY,
  )
export async function setup(page: Page, n = 2) {
  await page.goto('/')
  await page.getByLabel('無人機數量').fill(String(n))
  await next(page)
  await next(page)
  await next(page)
  await page.getByLabel('任務名稱').fill('校內展示')
  await page.getByRole('button', { name: '完成設定並儲存' }).click()
  await expect(page.getByRole('heading', { name: '系統總覽', exact: true })).toBeVisible()
}
