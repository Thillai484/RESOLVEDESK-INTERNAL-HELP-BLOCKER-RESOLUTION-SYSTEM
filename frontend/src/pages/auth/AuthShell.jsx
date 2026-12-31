import styles from './LoginPage.module.css'

/**
 * Shared full-screen corporate auth scene:
 * midnight navy backdrop, animated aurora orbs, fine grid,
 * gold hairline accents — used by login / invite / admin-register.
 */
export default function AuthShell({ kicker, title, subtitle, children, footer }) {
  return (
    <div className={styles.authPage}>
      {/* animated backdrop */}
      <div className={styles.aurora} aria-hidden="true">
        <span className={`${styles.orb} ${styles.orb1}`}/>
        <span className={`${styles.orb} ${styles.orb2}`}/>
        <span className={`${styles.orb} ${styles.orb3}`}/>
      </div>
      <div className={styles.gridOverlay} aria-hidden="true"/>
      <div className={styles.vignette} aria-hidden="true"/>

      <div className={styles.authCenter}>
        {/* Brand */}
        <div className={styles.brandRow}>
          <div className={styles.brandMark}>
            <div className={styles.logoBox}>R</div>
            <span className={styles.brandName}>ResolveDesk</span>
          </div>
        </div>

        {kicker && <div className={styles.kicker}>{kicker}</div>}
        {title && <h1 className={styles.heroTitle}>{title}</h1>}
        {subtitle && <p className={styles.heroSub}>{subtitle}</p>}

        <div className={styles.authCard}>{children}</div>

        {footer && <div className={styles.authFooter}>{footer}</div>}
      </div>
    </div>
  )
}
