import { useEffect, useState } from 'react'
import styles from './DashboardShell.module.css'

/** Smooth zero-dependency count-up animation (respects reduced motion). */
export function AnimatedNumber({ value = 0, duration = 550 }) {
  const target = Number(value) || 0
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const prefersReduced = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced || target === 0) {
      setDisplay(target)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(Math.round(target * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])

  return <>{display.toLocaleString()}</>
}

/**
 * Royal enterprise dashboard shell — shared design language with
 * subtle per-role identity, staggered entrance motion, and a
 * responsive 2-column grid (no fixed overlap at any viewport).
 */
export default function DashboardShell({ title, subtitle, roleBadge, eyebrow, children, actions }) {
  return (
    <div className={`${styles.dashboardPage} ${roleBadge ? styles['role_' + roleBadge] : ''}`}>
      {/* Subtle ambient royal wash */}
      <div className={styles.ambientWash} aria-hidden="true"/>

      <div className={styles.inner}>
        {/* Header */}
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            {eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}
            <h1 className={styles.title}>{title}</h1>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {roleBadge && (
            <span className={`${styles.badge} ${styles[roleBadge]}`}>
              <span className={styles.badgeDot}/>
              {roleBadge.replace(/_/g, ' ')}
            </span>
          )}
        </header>

        {/* Responsive 2-column workspace grid */}
        <div className={`${styles.workspaceGrid} ${!actions ? styles.singleCol : ''}`}>
          <div className={styles.content}>{children}</div>

          {actions && (
            <aside className={styles.actionsPanel} aria-label="Quick actions">
              <div className={styles.actionsHeader}>
                <h3 className={styles.actionsTitle}>Quick Actions</h3>
                <span className={styles.actionsAccent}/>
              </div>
              <div className={styles.actionsList}>{actions}</div>
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}
