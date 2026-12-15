import { MockSource } from '../mock/MockSource'
import type { DataSource } from '../types/monitoring'

export function createDataSource(): DataSource {
  return new MockSource()
}
export const MOCK_INTERVAL_MS = 1000
