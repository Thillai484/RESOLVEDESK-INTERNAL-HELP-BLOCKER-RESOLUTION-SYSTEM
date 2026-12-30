import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { directoryApi } from '../../services/api'
import { Users, Mail, Phone } from 'lucide-react'

const ROLE_COLORS = {
  ADMIN: '#7C3AED', MANAGER: '#2563EB', SUPPORT_AGENT: '#0891B2', EMPLOYEE: '#16A34A',
}

export default function ManagerTeamPage() {
  const [searchParams] = useSearchParams()
  const [departments, setDepartments] = useState([])
  const [deptId, setDeptId] = useState(searchParams.get('dept') || '')
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    directoryApi.myDepartments()
      .then(r => {
        const depts = r.data || []
        setDepartments(depts)
        if (!deptId && depts.length) setDeptId(depts[0].id)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!deptId) { setMembers([]); return }
    setLoading(true)
    directoryApi.departmentMembers(deptId)
      .then(r => setMembers(r.data || []))
      .catch(() => setMembers([]))
      .finally(() => setLoading(false))
  }, [deptId])

  const currentDept = departments.find(d => d.id === deptId)

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Members</h1>
          <p className="page-subtitle">{currentDept ? `Members of ${currentDept.name}` : 'Your department teams'}</p>
        </div>
        {departments.length > 0 && (
          <select className="form-input form-select" style={{ width:220 }} value={deptId} onChange={e => setDeptId(e.target.value)}>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
      </div>

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:'3rem', display:'flex', justifyContent:'center' }}><div className="spinner" style={{ width:28, height:28 }}/></div>
        ) : members.length === 0 ? (
          <div className="empty-state"><Users size={48}/><p>No members in this department</p></div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Member</th><th>Email</th><th>Phone</th><th>Role</th></tr></thead>
              <tbody>
                {members.map(m => (
                  <tr key={m.id}>
                    <td style={{ fontWeight:500 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:'.65rem' }}>
                        <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--color-primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'.85rem', fontWeight:700, flexShrink:0 }}>
                          {m.fullName?.[0]}
                        </div>
                        {m.fullName}
                      </div>
                    </td>
                    <td style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>
                      <Mail size={12} style={{ display:'inline', marginRight:4 }}/>{m.email}
                    </td>
                    <td style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>
                      {m.phoneNumber ? <><Phone size={12} style={{ display:'inline', marginRight:4 }}/>{m.phoneNumber}</> : '—'}
                    </td>
                    <td><span className="pill" style={{ background: ROLE_COLORS[m.role] + '1a', color: ROLE_COLORS[m.role] }}>{m.role?.replace('_',' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
