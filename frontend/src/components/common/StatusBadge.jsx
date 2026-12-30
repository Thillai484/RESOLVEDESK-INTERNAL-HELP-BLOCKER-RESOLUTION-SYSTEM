import { STATUS_LABELS } from '../../utils/constants'

const cls = {
  NEW: 'pill-new', ASSIGNED: 'pill-assigned', IN_PROGRESS: 'pill-inprogress',
  WAITING_FOR_EMPLOYEE: 'pill-waiting', RESOLVED: 'pill-resolved',
  CLOSED: 'pill-closed', REOPENED: 'pill-reopened', CANCELLED: 'pill-cancelled',
}

export default function StatusBadge({ status }) {
  if (!status) return null
  return <span className={`pill ${cls[status] || ''}`}>{STATUS_LABELS[status] || status}</span>
}
