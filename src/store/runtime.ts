import type { DataSource, Scenario } from '../types/monitoring'
import { assessFrame, nextToastKeys } from '../services/alerts'
import { createDataSource, MOCK_INTERVAL_MS } from '../services/source'
import { useProject } from './project'
import { emptyFrame, useTelemetry } from './telemetry'

let source: DataSource | null = null
let disposeActive: (() => void) | null = null
function publish(now: number) {
  if (!source) return
  const frame = source.read()
  const prev = useTelemetry.getState()
  const { links, alerts } = assessFrame(
    frame,
    useProject.getState().config.settings,
    now,
    prev.alerts,
  )
  const linkKeys = Object.keys(links)
  const linksStable =
    linkKeys.length === Object.keys(prev.links).length &&
    linkKeys.every((k) => links[k] === prev.links[k])
  const toasts = nextToastKeys(prev.alerts, alerts, prev.toastKeys)
  useTelemetry.setState({
    ...frame,
    links: linksStable ? prev.links : links,
    alerts: !alerts.length && !prev.alerts.length ? prev.alerts : alerts,
    toastKeys:
      toasts.length === prev.toastKeys.length && toasts.every((v, i) => v === prev.toastKeys[i])
        ? prev.toastKeys
        : toasts,
  })
}

/** 由入口啟動一次。切頁不影響時鐘。停用或清除專案時釋放整個來源。 */
export function startMonitoring() {
  if (disposeActive) return disposeActive
  let timer: ReturnType<typeof setInterval> | null = null
  function stop() {
    if (timer !== null) clearInterval(timer)
    timer = null
    source = null
    useTelemetry.setState(emptyFrame())
  }
  function sync() {
    const { config, stage } = useProject.getState()
    if (stage !== 'ready' || !config.settings.simulation || !config.drones.length) {
      if (source) stop()
      return
    }
    const now = Date.now()
    source ??= createDataSource()
    source.configure(config.drones, now)
    publish(now)
    timer ??= setInterval(() => {
      const at = Date.now()
      source?.tick(at)
      publish(at)
    }, MOCK_INTERVAL_MS)
  }
  sync()
  const unsubscribe = useProject.subscribe((s, prev) => {
    if (
      s.stage !== prev.stage ||
      s.config.drones !== prev.config.drones ||
      s.config.settings !== prev.config.settings
    )
      sync()
  })
  const dispose = () => {
    if (disposeActive !== dispose) return
    unsubscribe()
    stop()
    disposeActive = null
  }
  disposeActive = dispose
  return dispose
}
export function runScenario(key: string, action: Scenario) {
  const now = Date.now()
  source?.scenario(key, action, now)
  publish(now)
}
export function resetSimulation(key: string) {
  const now = Date.now()
  source?.reset(key, now)
  publish(now)
}
