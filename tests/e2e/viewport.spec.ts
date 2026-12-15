import { test, expect, nav, setup } from './fixtures'

test('筆電視窗可在首屏完成數量設定', async ({ page }, info) => {
  await page.goto('/')
  const count = page.getByLabel('無人機數量')
  const next = page.getByRole('button', { name: '下一步' })
  const steps = page.getByRole('navigation', { name: '初始化步驟' })
  await expect(steps.getByRole('button')).toHaveCount(4)
  await expect(page.getByText('機體參考圖')).toHaveCount(0)
  for (const size of [{ width: 1366, height: 768 }, { width: 1280, height: 600 }]) {
    await page.setViewportSize(size)
    await count.fill('0')
    await expect(next).toBeDisabled()
    await expect(page.getByText('請輸入 1 至 64 的正整數。')).toBeInViewport({ ratio: 1 })
    await expect(steps).toBeInViewport({ ratio: 1 })
    await expect(next).toBeInViewport({ ratio: 1 })
    const bounds = (await count.boundingBox())!
    expect(Math.abs(bounds.x + bounds.width / 2 - size.width / 2)).toBeLessThan(2)
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true)
  }
  await count.fill('')
  await page.getByRole('button', { name: '增加一架' }).click()
  await page.getByRole('button', { name: '增加一架' }).click()
  await page.getByRole('button', { name: '減少一架' }).click()
  await expect(count).toHaveValue('1')
  await page.screenshot({ path: info.outputPath('筆電首屏.png') })
  await next.click()
  await expect(page.getByLabel('第 1 架無人機 ID')).toHaveValue('UAV_01')
})

test('展示上限及較小視窗的五頁版面', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await setup(page, 64)
  await expect(page.getByRole('link', { name: 'UAV_64', exact: true })).toBeVisible()
  await nav(page, '隊形設定')
  await page.getByLabel('靜態圖形模板').selectOption('圓形')
  await page.getByRole('button', { name: '套用模板', exact: true }).click()
  await expect(page.getByRole('button', { name: /^點位 UAV_/ })).toHaveCount(64)
  await page.getByLabel('靜態圖形模板').selectOption('直線')
  await page.getByRole('button', { name: '套用模板', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '套用模板' }).click()
  await expect(page.getByLabel('UAV_01 X (m)', { exact: true })).toHaveValue('-4.00')
  for (const width of [1024, 390]) {
    await page.setViewportSize({ width, height: 800 })
    for (const name of ['無人機管理', '隊形設定', '即時狀態監控', '系統設定', '系統總覽']) {
      await nav(page, name)
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + width).toBe(true)
    }
  }
})
