import SlaMonitor from '../../components/SlaMonitor'

export default function ManagerSlaPage() {
  return (
    <SlaMonitor
      title="SLA Monitoring"
      subtitle="Requests in your departments approaching or past SLA deadlines"
      listParams={{}}
    />
  )
}
