import SlaMonitor from '../../components/SlaMonitor'

export default function AgentSlaPage() {
  return (
    <SlaMonitor
      title="SLA Tracking"
      subtitle="Response and resolution deadlines for requests assigned to you"
      listParams={{ mine: true }}
    />
  )
}
