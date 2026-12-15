import { describe, expect, it } from 'vitest'
import {
  addTarget,
  countFrom,
  DEMO_LIMIT,
  displayId,
  emptyProject,
  idProblems,
  normalized,
  projectProblem,
  resizeFleet,
  writePoint,
} from '../../src/services/project'
import { availableTemplates, templatePoints, xyPoints } from '../../src/services/geometry'
import { readSaved, removeSaved, STORAGE_KEY, writeSaved } from '../../src/services/storage'

const project = (n = 3) => ({ ...resizeFleet(emptyProject(), n), mission: '群飛展示' })

describe('機群及隊形', () => {
  it('首次設定保持空白', () => {
    const p = emptyProject()
    expect(p.drones).toEqual([])
    expect(p.mission).toBe('')
    expect(p.formations[0].points).toEqual({})
  })
  it.each(['', ' ', '-1', '0', '0.5', '1.2', '1e2', 'x', String(DEMO_LIMIT + 1)])(
    '拒絕無效數量 %j',
    (raw) => expect(countFrom(raw)).toBeNull(),
  )
  it('允許邊界及兩位以上的編號', () => {
    expect(countFrom(' 01 ')).toBe(1)
    expect(countFrom(String(DEMO_LIMIT))).toBe(DEMO_LIMIT)
    expect(displayId(' T ', 1)).toBe('T_01')
    expect(displayId('T', 101)).toBe('T_101')
  })
  it('保留機體與點位關聯，增量編號會跳過既有 ID', () => {
    let p = addTarget(project(2))
    const k = p.drones[0].key
    p.drones[0].id = 'UAV_03'
    p = writePoint(p, p.formations[0].key, k, { x: 1.23456789 })
    const larger = resizeFleet(p, 3)
    expect(larger.drones.map((d) => d.id)).toEqual(['UAV_03', 'UAV_02', 'UAV_04'])
    expect(larger.drones[0].key).toBe(k)
    for (const f of larger.formations)
      expect(f.points[larger.drones[2].key]).toEqual({ x: null, y: null, z: null })
    expect(larger.formations[1].points[k].x).toBeNull()
    const smaller = resizeFleet(larger, 1)
    expect(smaller.formations[0].points[k].x).toBe(1.23456789)
    expect(smaller.formations.every((f) => Object.keys(f.points).length === 1)).toBe(true)
  })
  it('檢查去除前後空白的重複 ID 與空白 ID', () => {
    const p = project()
    p.drones[0].id = ' UAV_02 '
    p.drones[2].id = ' '
    expect(idProblems(p.drones).size).toBe(3)
    expect(projectProblem(p)).toContain('ID')
  })
  it('刪除及重新命名不影響其他隊形或下個序號', () => {
    let p = addTarget(addTarget(project()))
    p = { ...p, formations: p.formations.filter((_, i) => i !== 1) }
    p.formations[1].name = '第二組'
    expect(addTarget(p).formations.map((f) => f.name)).toEqual(['起始隊形', '第二組', '目標隊形 3'])
  })
  it('只繪製完整 XY，Z 缺失仍為 null', () => {
    let p = project(1)
    const k = p.drones[0].key
    p = writePoint(p, p.formations[0].key, k, { x: 0 })
    expect(xyPoints(p.formations[0], p.drones)).toHaveLength(0)
    p = writePoint(p, p.formations[0].key, k, { y: -1.25 })
    expect(xyPoints(p.formations[0], p.drones)[0]).toMatchObject({ x: 0, y: -1.25, z: null })
  })
  it.each([
    [0, ['自訂']],
    [1, ['自訂']],
    [2, ['自訂', '直線']],
    [3, ['自訂', '直線', '圓形', 'V 形']],
    [4, ['自訂', '方形', '直線', '圓形', 'V 形']],
    [DEMO_LIMIT, ['自訂', '方形', '直線', '圓形', 'V 形']],
  ] as const)('%i 個點位只提供可構成的模板', (count, expected) => {
    expect(availableTemplates(count)).toEqual(expected)
  })
  it('點數不足時不產生模板座標', () => {
    expect(templatePoints(project(1).drones, '直線')).toBeNull()
    expect(templatePoints(project(2).drones, '圓形')).toBeNull()
    expect(templatePoints(project(2).drones, 'V 形')).toBeNull()
    expect(templatePoints(project(3).drones, '方形')).toBeNull()
  })
  it('各支援數量均有獨立完整點位，方形保有四角、V 形保有頂點與兩端', () => {
    for (let n = 2; n <= DEMO_LIMIT; n++) {
      const { drones } = project(n)
      for (const template of availableTemplates(n)) {
        if (template === '自訂') continue
        const points = templatePoints(drones, template)!
        expect(Object.keys(points)).toEqual(drones.map((d) => d.key))
        const positions = Object.values(points).map(({ x, y, z }) => {
          expect(z).toBe(0)
          expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true)
          if (template === '方形') expect(Math.max(Math.abs(x!), Math.abs(y!))).toBe(4)
          if (template === '圓形') expect(Math.hypot(x!, y!)).toBeCloseTo(4, 3)
          if (template === '直線') expect(y).toBe(0)
          return [x, y]
        })
        expect(new Set(positions.map(([x, y]) => x + ',' + y)).size).toBe(n)
        if (template === '方形')
          expect(positions).toEqual(expect.arrayContaining([[-4, 4], [4, 4], [4, -4], [-4, -4]]))
        if (template === 'V 形')
          expect(positions).toEqual(expect.arrayContaining([[-4, 2], [0, -2], [4, 2]]))
      }
    }
  })
})

describe('手動儲存及資料結構', () => {
  function memory() {
    const values = new Map<string, string>()
    return {
      values,
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => {
        values.set(k, v)
      },
      removeItem: (k: string) => {
        values.delete(k)
      },
    }
  }
  it('儲存設定、保留原始精度，移除時只操作專案專用鍵', () => {
    const db = memory()
    db.setItem('another-project', 'keep')
    expect(readSaved(db)).toBeNull()
    const p = project(1),
      d = p.drones[0]
    d.id = ' A-1 '
    p.mission = ' 任務 '
    p.formations[0].points[d.key].x = -1.123456789
    p.settings.precision = 0
    writeSaved(db, p)
    expect(readSaved(db)).toEqual(normalized(p))
    expect(readSaved(db)?.formations[0].points[d.key].x).toBe(-1.123456789)
    expect(Object.keys(JSON.parse(db.getItem(STORAGE_KEY)!)).sort()).toEqual(Object.keys(p).sort())
    removeSaved(db)
    expect(db.getItem('another-project')).toBe('keep')
  })
  it('只載入設定欄位，額外的歷次模擬資料不會被帶入', () => {
    const db = memory(),
      p = project()
    db.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...p, samples: { old: true }, leaderKey: p.drones[0].key }),
    )
    expect(readSaved(db)).toEqual(normalized(p))
  })
  it('錯誤 JSON 及格式錯誤都保留原始儲存內容', () => {
    const db = memory()
    for (const raw of ['{', 'null', '{"version":40}', '{}']) {
      db.setItem(STORAGE_KEY, raw)
      expect(() => readSaved(db)).toThrow()
      expect(db.getItem(STORAGE_KEY)).toBe(raw)
    }
  })
  it('拒絕缺少關聯、錯誤類別、非有限值、異常門檻', () => {
    let p = project()
    delete p.formations[0].points[p.drones[0].key]
    expect(projectProblem(p)).toBeTruthy()
    p = project()
    p.formations[0].kind = 'target'
    expect(projectProblem(p)).toBeTruthy()
    p = project()
    p.formations[0].points[p.drones[0].key].x = NaN
    expect(projectProblem(p)).toBeTruthy()
    p = project()
    p.settings.timeout = 0
    expect(projectProblem(p)).toBeTruthy()
    p = project()
    p.settings.cpuMax = 101
    expect(projectProblem(p)).toBeTruthy()
  })
  it('驗證或寫入失敗不覆蓋舊資料', () => {
    const db = memory()
    writeSaved(db, project())
    const old = db.getItem(STORAGE_KEY)
    expect(() => writeSaved(db, emptyProject())).toThrow()
    expect(db.getItem(STORAGE_KEY)).toBe(old)
    expect(() =>
      writeSaved(
        {
          setItem: () => {
            throw Error('空間不足')
          },
        },
        project(),
      ),
    ).toThrow('空間不足')
  })
})
