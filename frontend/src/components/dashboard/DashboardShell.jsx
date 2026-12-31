import styles from './DashboardShell.module.css'

/**
 * Modern SaaS dashboard shell — refined header, stat cards, layout.
 * Used by all role dashboards for consistent UI.
 */
export default function DashboardShell({ title, subtitle, roleBadge, children, actions }) {
  return (
    <div className={styles.dashboardPage}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {roleBadge && <span className={`${styles.badge} ${styles[roleBadge]}`}>{roleBadge}</span>}
      </header>

      {/* Content */}
      <div className={styles.content}>{children}</div>

      {/* Quick actions floating panel */}
      {actions && (
        <aside className={styles.actionsPanel}>
          <h3 className={styles.actionsTitle}>Quick Actions</h3>
          <div className={styles.actionsList}>{actions}</div>
        </aside>
      )}
    </div>
  )
}
