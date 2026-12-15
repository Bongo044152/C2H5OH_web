import { emptyProject } from '../services/project'
import { readSaved, removeSaved, writeSaved } from '../services/storage'
import { notify, useFeedback } from './feedback'
import { useProject } from './project'

const reason = (e: unknown) => (e instanceof Error ? e.message : '瀏覽器拒絕存取本機資料。')
export function loadWorkspace() {
  try {
    const config = readSaved(window.localStorage)
    if (config) useProject.setState({ config, stage: 'ready', dirty: false, fieldIssues: {} })
  } catch (e) {
    useProject.setState({ stage: 'damaged', storageError: reason(e) })
  }
}
export function saveWorkspace(): boolean {
  const { config, fieldIssues } = useProject.getState()
  try {
    const issue = Object.values(fieldIssues)[0]
    if (issue) throw new Error(issue)
    const saved = writeSaved(window.localStorage, config)
    useProject.setState({ config: saved, stage: 'ready', dirty: false })
    notify('已儲存設定')
    return true
  } catch (e) {
    notify('無法儲存設定', 'error', reason(e))
    return false
  }
}
export function clearWorkspace() {
  try {
    removeSaved(window.localStorage)
    useFeedback.setState({ messages: [] })
    useProject.setState({
      config: emptyProject(),
      stage: 'setup',
      dirty: false,
      fieldIssues: {},
      storageError: '',
    })
  } catch (e) {
    notify('無法清除本機資料', 'error', reason(e))
  }
}
