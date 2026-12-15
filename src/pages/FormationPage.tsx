import { useSearchParams } from 'react-router-dom'
import { FormationEditor } from '../components/formations/FormationEditor'
export function FormationPage() {
  const [params] = useSearchParams()
  return (
    <FormationEditor
      key={params.get('formation')}
      initialKey={params.get('formation') ?? undefined}
    />
  )
}
