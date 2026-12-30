import { PRIORITY_COLORS } from '../../utils/constants'

const labels = { LOW:'Low', MEDIUM:'Medium', HIGH:'High', CRITICAL:'Critical' }
const cls    = { LOW:'pill-low', MEDIUM:'pill-medium', HIGH:'pill-high', CRITICAL:'pill-critical' }

export default function PriorityBadge({ priority }) {
  if (!priority) return null
  return <span className={`pill ${cls[priority] || 'pill-medium'}`}>{labels[priority] || priority}</span>
}
