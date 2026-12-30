import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'.5rem', justifyContent:'center', marginTop:'1.25rem' }}>
      <button className="btn btn-ghost" onClick={() => onPage(page - 1)} disabled={page === 0} style={{ padding:'.35rem .6rem' }}>
        <ChevronLeft size={16}/>
      </button>
      <span style={{ fontSize:'.85rem', color:'var(--color-text-muted)' }}>
        Page {page + 1} of {totalPages}
      </span>
      <button className="btn btn-ghost" onClick={() => onPage(page + 1)} disabled={page >= totalPages - 1} style={{ padding:'.35rem .6rem' }}>
        <ChevronRight size={16}/>
      </button>
    </div>
  )
}
