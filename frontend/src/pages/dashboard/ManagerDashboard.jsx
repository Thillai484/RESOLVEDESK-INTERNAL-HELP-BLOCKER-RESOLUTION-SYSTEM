import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { directoryApi } from '../../services/api'
import { useDashboard, greeting } from './useDashboard'
import DashboardShell, { AnimatedNumber } from '../../components/dashboard/DashboardShell'
import RecentRequests from './RecentRequests'
import styles from '../../components/dashboard/DashboardShell.module.css'
import { Ticket, Clock, TrendingUp, CheckCircle, AlertTriangle, BarChart3, Users, Shield, ArrowRight, Mail, Phone } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'

const STAT_CARDS = [
  { key:'totalRequests',      label:'Total Requests',  icon:Ticket,        color:'#153A75', bg:'rgba(21,58,117,0.1)' },
  { key:'openRequests',       label:'Open',            icon:Clock,         color:'#B58E43', bg:'rgba(197,160,89,0.14)' },
  { key:'inProgressRequests', label:'In Progress',     icon:TrendingUp,    color:'#4B2C94', bg:'rgba(75,44,148,0.1)' },
  { key:'resolvedRequests',   label:'Resolved',        icon:CheckCircle,   color:'#177E5C', bg:'rgba(23,126,92,0.1)' },
  { key:'activeBlockers',     label:'Active Blockers', icon:AlertTriangle, color:'#B83232', bg:'rgba(184,50,50,0.1)' },
  { key:'overdueRequests',    label:'Overdue',         icon:Clock,         color:'#C53030', bg:'rgba(197,48,48,0.1)' },
  { key:'slaBreaches',        label:'SLA Breaches',    icon:Shield,        color:'#9C6715', bg:'rgba(183,121,31,0.12)' },
  { key:'activeEmployees',    label:'Team Members',    icon:Users,         color:'#147A7B', bg:'rgba(20,122,123,0.1)' },
]

const ROLE_COLORS = {
  ADMIN:         { bg: 'rgba(197,160,89,0.16)', color: '#9C762B' },
  MANAGER:       { bg: 'rgba(21,58,117,0.12)',  color: '#153A75' },
  SUPPORT_AGENT: { bg: 'rgba(20,122,123,0.12)', color: '#147A7B' },
  EMPLOYEE:      { bg: 'rgba(30,111,92,0.12)',  color: '#1E6F5C' },
}

export default function ManagerDashboard() {
  const { profile, companyName } = useAuth()
  const { stats, recent, loading } = useDashboard()
  const [myDepts, setMyDepts] = useState([])
  const [team, setTeam] = useState([])
  const [teamLoading, setTeamLoading] = useState(true)

  useEffect(() => {
    directoryApi.myDepartments()
      .then(async r => {
        const depts = r.data || []
        setMyDepts(depts)
        const byId = new Map()
        await Promise.all(depts.map(async d => {
          try {
            const mr = await directoryApi.departmentMembers(d.id)
            for (const m of (mr.data || [])) {
              if (!byId.has(m.id)) {
                byId.set(m.id, { ...m, departments: [d.name] })
              } else if (!byId.get(m.id).departments.includes(d.name)) {
                byId.get(m.id).departments.push(d.name)
              }
            }
          } catch {}
        }))
        setTeam(Array.from(byId.values()))
      })
      .catch(() => {})
      .finally(() => setTeamLoading(false))
  }, [])

  const quickActions = [
    { to:'/requests',           label:'Department Requests', icon:Ticket },
    { to:'/manager/team',       label:'Team Members',        icon:Users },
    { to:'/blockers',           label:'Blocker Monitoring',  icon:AlertTriangle },
    { to:'/manager/sla',        label:'SLA Monitoring',      icon:Clock },
    { to:'/analytics',          label:'Analytics & Trends',  icon:BarChart3 },
  ]

  return (
    <DashboardShell
      eyebrow={`${companyName || 'Organization'} · Department Oversight`}
      title={`${greeting()}, ${profile?.fullName?.split(' ')[0]}`}
      subtitle="Monitor your team, department workload, SLA health, and active blockers in real time."
      roleBadge="MANAGER"
      actions={quickActions.map(q => (
        <Link key={q.to} to={q.to} className={styles.actionLink}>
          <div className={styles.actionIcon}><q.icon size={16}/></div>
          <span>{q.label}</span>
          <ArrowRight size={13} className={styles.actionArrow}/>
        </Link>
      ))}
    >
      {/* Animated KPI cards */}
      <div className={styles.statsGrid}>
        {STAT_CARDS.map((c, idx) => (
          <div key={c.key} className={styles.statCard} style={{ animationDelay: `${0.06 + idx * 0.04}s` }}>
            <div className={styles.statIcon} style={{ color: c.color, background: c.bg }}>
              <c.icon size={20}/>
            </div>
            <div className={styles.statBody}>
              <div className={styles.statValue}><AnimatedNumber value={stats?.[c.key] ?? 0}/></div>
              <div className={styles.statLabel}>{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* My Team (Employees under this Manager) */}
      <div className={styles.glassCard} style={{ padding:0 }}>
        <div className={styles.cardHeadFlush}>
          <div>
            <h3 className={styles.cardTitle}>
              <Users size={17} style={{ color: 'var(--role-accent)' }}/> My Team
              {!teamLoading && (
                <span className="pill pill-new" style={{ marginLeft:'.25rem' }}>{team.length}</span>
              )}
            </h3>
            {myDepts.length > 0 && (
              <div style={{ fontSize:'.75rem', color:'var(--color-text-muted)', marginTop:'.2rem' }}>
                {myDepts.map(d => d.name).join(' · ')}
              </div>
            )}
          </div>
          <Link to="/manager/team" className={styles.viewAll}>
            View full team <ArrowRight size={13}/>
          </Link>
        </div>

        <div style={{ padding:'0.9rem 1.25rem 1.15rem' }}>
          {teamLoading ? (
            <div style={{ display:'flex', justifyContent:'center', padding:'1.5rem' }}>
              <div className="spinner" style={{ width:24, height:24 }}/>
            </div>
          ) : myDepts.length === 0 ? (
            <div className={styles.emptyState} style={{ padding:'1.5rem' }}>
              <Users size={30}/>
              <p>No department assigned to you yet</p>
              <span style={{ fontSize:'.78rem' }}>Ask your Administrator to assign you to a department to see your team here.</span>
            </div>
          ) : team.length === 0 ? (
            <div className={styles.emptyState} style={{ padding:'1.5rem' }}>
              <Users size={30}/>
              <p>No team members in your department(s) yet</p>
            </div>
          ) : (
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(230px, 1fr))', gap:'.8rem' }}>
              {team.map(m => {
                const rc = ROLE_COLORS[m.role] || ROLE_COLORS.EMPLOYEE
                const isSelf = m.id === profile?.id
                return (
                  <div
                    key={m.id}
                    style={{
                      display:'flex', alignItems:'flex-start', gap:'.75rem',
                      padding:'.85rem .95rem', borderRadius:12,
                      background:'var(--color-surface-2)', border:'1px solid var(--color-border)',
                    }}
                  >
                    {m.avatarUrl ? (
                      <img src={m.avatarUrl} alt="" style={{ width:38, height:38, borderRadius:'50%', objectFit:'cover', border:'1.5px solid var(--color-gold)', flexShrink:0 }}/>
                    ) : (
                      <div style={{
                        width:38, height:38, borderRadius:'50%',
                        background:'linear-gradient(135deg, #0D244A, #153A75)',
                        color:'#E6CA8A', fontWeight:700, fontSize:'.9rem',
                        display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
                      }}>
                        {m.fullName?.[0] || 'U'}
                      </div>
                    )}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:'.4rem', flexWrap:'wrap' }}>
                        <span className="truncate" style={{ fontWeight:700, fontSize:'.86rem', color:'var(--color-text)' }}>
                          {m.fullName}
                        </span>
                        {isSelf && (
                          <span style={{ fontSize:'.62rem', fontWeight:700, color:'var(--color-gold)', textTransform:'uppercase' }}>You</span>
                        )}
                      </div>
                      <span className="pill" style={{ background: rc.bg, color: rc.color, marginTop:'.25rem', fontSize:'.64rem' }}>
                        {m.role?.replace(/_/g, ' ')}
                      </span>
                      <div style={{ fontSize:'.72rem', color:'var(--color-text-muted)', marginTop:'.35rem', display:'flex', flexDirection:'column', gap:'.1rem' }}>
                        <span className="truncate" style={{ display:'inline-flex', alignItems:'center', gap:'.28rem' }}>
                          <Mail size={10}/> {m.email}
                        </span>
                        {m.phoneNumber && (
                          <span style={{ display:'inline-flex', alignItems:'center', gap:'.28rem' }}>
                            <Phone size={10}/> {m.phoneNumber}
                          </span>
                        )}
                        <span style={{ fontSize:'.68rem', color:'var(--color-text-light)' }}>
                          {m.departments.join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Workload chart */}
      {!loading && stats && stats.requestsByDepartment?.length > 0 && (
        <div className={styles.glassCard}>
          <div className={styles.cardHead}>
            <h3 className={styles.cardTitle}>
              <BarChart3 size={17} style={{ color: 'var(--role-accent)' }}/> Requests by Department — Team Workload
            </h3>
            <Link to="/analytics" className={styles.viewAll}>
              Full analytics <ArrowRight size={13}/>
            </Link>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stats.requestsByDepartment} margin={{ top:8, right:12, left:-12, bottom:4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false}/>
              <XAxis dataKey="name" tick={{ fontSize:12, fill:'var(--color-text-muted)' }} axisLine={false} tickLine={false}/>
              <YAxis allowDecimals={false} tick={{ fontSize:12, fill:'var(--color-text-muted)' }} axisLine={false} tickLine={false}/>
              <Tooltip
                cursor={{ fill: 'rgba(197,160,89,0.08)' }}
                contentStyle={{
                  background:'var(--color-surface)',
                  border:'1px solid var(--color-border)',
                  borderRadius:'10px',
                  boxShadow:'var(--shadow-md)',
                }}
                itemStyle={{ color:'var(--color-text)', fontWeight:600 }}
                labelStyle={{ color:'var(--color-text-muted)', marginBottom:4 }}
              />
              <Bar dataKey="value" fill="#153A75" radius={[6,6,0,0]} maxBarSize={56} animationDuration={700}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent requests */}
      <div className={styles.glassCard} style={{ padding:0 }}>
        <div className={styles.cardHeadFlush}>
          <h3 className={styles.cardTitle}>
            <Ticket size={17} style={{ color: 'var(--role-accent)' }}/> Department Requests
          </h3>
          <Link to="/requests" className={styles.viewAll}>
            View all <ArrowRight size={13}/>
          </Link>
        </div>
        <div style={{ padding:'0.5rem 0.75rem 0.75rem' }}>
          <RecentRequests requests={recent} loading={loading}/>
        </div>
      </div>
    </DashboardShell>
  )
}
