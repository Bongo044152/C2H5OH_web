import { test, expect, setup, nav, readSaved } from './fixtures'

test('十五項監控、定時更新、每機異常、凍結最後讀值及通知去重', async ({ page }, info) => {
  await page.clock.install()
  await setup(page, 4)
  const p = (await readSaved(page))!
  await nav(page, '即時狀態監控')
  const detail = page.locator('#drone-detail'),
    alerts = page.locator('#current-alerts')
  for (const name of [
    '無人機 ID',
    '飛控類型',
    '機群身分',
    '連線狀態',
    'GPS 緯度',
    'GPS 經度',
    '本地座標 X / Y / Z',
    '速度',
    '高度',
    '姿態 Roll / Pitch / Yaw',
    '電池電量',
    'CPU 負載',
    '飛行模式',
    'GPS 定位品質',
    '通訊延遲',
    '最後資料更新時間',
  ]) {
    await expect(detail.getByText(name, { exact: false }).first()).toBeVisible()
  }
  const timestamp = detail.locator('dt', { hasText: '最後資料更新時間' }).locator('+ dd')
  const firstTime = await timestamp.innerText()
  await page.clock.runFor(2100)
  await expect(timestamp).not.toHaveText(firstTime)
  await page.getByRole('button', { name: '模擬低電量', exact: true }).click()
  await expect(alerts.getByText('電池電量過低', { exact: true })).toBeVisible()
  const lowToast = page.getByRole('button', { name: '關閉通知 UAV_01 · 電池電量過低', exact: true })
  await lowToast.click()
  await page.clock.runFor(3000)
  await expect(lowToast).toHaveCount(0)
  await expect(alerts.getByText('電池電量過低', { exact: true })).toBeVisible()
  await page.getByLabel('測試無人機').selectOption(p.drones[1].key)
  await page.getByRole('button', { name: '模擬 CPU 高負載', exact: true }).click()
  await expect(alerts.locator('tbody tr')).toHaveCount(2)
  await nav(page, '無人機管理')
  await page.getByLabel('第 2 架無人機 ID').fill('MIX_02')
  await expect(page.getByRole('button', { name: '關閉通知 MIX_02 · CPU 負載過高' })).toBeVisible()
  await nav(page, '系統總覽')
  await page.getByRole('link', { name: /MIX_02 CPU 負載過高/ }).click()
  await expect(page.getByLabel('測試無人機')).toHaveValue(p.drones[1].key)
  await page.getByRole('button', { name: '恢復正常模擬狀態' }).click()
  await expect(alerts.locator('tbody tr')).toHaveCount(1)
  await page.getByLabel('測試無人機').selectOption(p.drones[0].key)
  await page.getByRole('button', { name: '恢復正常模擬狀態' }).click()
  await page.getByRole('button', { name: '模擬低電量', exact: true }).click()
  await expect(lowToast).toBeVisible()
  await page.getByRole('button', { name: '模擬連線中斷', exact: true }).click()
  const frozen = await timestamp.innerText()
  await page.clock.runFor(6500)
  await expect(timestamp).toHaveText(frozen)
  await expect(detail.getByText(/最後一筆模擬資料/)).toBeVisible()
  await expect(alerts.getByText('無人機連線中斷', { exact: true })).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: info.outputPath('即時監控.png'), fullPage: true })
  await page.getByLabel('查看無人機').selectOption(p.drones[3].key)
  await expect(detail.locator('dt', { hasText: 'GPS 緯度' }).locator('+ dd')).toHaveText('—')
  await page.getByRole('button', { name: '重置模擬資料', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '重置模擬資料' }).click()
  await expect(alerts.getByText('無人機連線中斷', { exact: true })).toBeVisible()
  await page.getByLabel('測試無人機').selectOption(p.drones[0].key)
  await page.getByRole('button', { name: '重置模擬資料', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '重置模擬資料' }).click()
  await expect(alerts.getByText('目前沒有異常警告')).toBeVisible()
  await nav(page, '系統總覽')
  await expect(page.getByRole('link', { name: 'MIX_02', exact: true })).toBeVisible()
})

test('門檻驗證與即時生效、停用來源、恢復預設及模擬資料不持久化', async ({ page }) => {
  await setup(page)
  await nav(page, '隊形設定')
  await page.getByRole('button', { name: '新增目標隊形' }).click()
  await nav(page, '系統設定')
  const battery = page.getByRole('textbox', { name: '電池電量門檻（%）', exact: true })
  const timeout = page.getByRole('textbox', { name: '模擬連線逾時（秒）', exact: true })
  await battery.fill('101')
  await expect(battery).toHaveAttribute('aria-invalid', 'true')
  await timeout.fill('0')
  await expect(timeout).toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: '儲存設定', exact: true }).click()
  await expect(page.getByText('無法儲存設定', { exact: true })).toBeVisible()
  await battery.fill('100')
  await timeout.fill('0.5')
  await expect(page.getByRole('button', { name: '關閉通知 UAV_01 · 電池電量過低' })).toBeVisible()
  await page.getByRole('switch', { name: '模擬資料模式' }).click()
  await expect(page.getByRole('button', { name: /關閉通知.*電池電量過低/ })).toHaveCount(0)
  await nav(page, '即時狀態監控')
  await expect(page.locator('#current-alerts').getByText('目前尚無資料來源')).toBeVisible()
  await expect(page.getByRole('button', { name: '模擬低電量' })).toBeDisabled()
  await expect(page.locator('#drone-detail').getByText('未連線', { exact: true })).toHaveCount(0)
  await nav(page, '系統總覽')
  await expect(page.getByText('尚未決定', { exact: true }).first()).toBeVisible()
  await nav(page, '系統設定')
  await page.getByRole('button', { name: '儲存設定', exact: true }).click()
  await page.reload()
  await expect(page.getByText('尚無資料來源', { exact: true }).first()).toBeVisible()
  await nav(page, '系統設定')
  await page.getByRole('button', { name: '恢復預設設定', exact: true }).click()
  await page.getByRole('button', { name: '取消' }).click()
  await expect(battery).toHaveValue('100')
  await page.getByRole('button', { name: '恢復預設設定', exact: true }).click()
  await page.getByRole('button', { name: '恢復預設', exact: true }).click()
  await expect(battery).toHaveValue('20')
  await expect(timeout).toHaveValue('5')
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: '儲存設定', exact: true }).click()
  await nav(page, '即時狀態監控')
  await page.getByRole('button', { name: '模擬 CPU 高負載' }).click()
  await page.getByRole('button', { name: '儲存設定', exact: true }).click()
  const config = (await readSaved(page))!
  expect(config.mission).toBe('校內展示')
  expect(config.formations).toHaveLength(2)
  expect(Object.keys(config).sort()).toEqual(
    ['version', 'mission', 'prefix', 'drones', 'formations', 'nextTarget', 'settings'].sort(),
  )
  await page.reload()
  await expect(page.getByText('目前沒有異常警告', { exact: true })).toBeVisible()
})
