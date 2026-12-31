import styles from './LoginPage.module.css'

/**
 * Modern SaaS split-screen auth scene:
 * Left: branding + subtle particles
 * Right: glass-morphism form card
 */
export default function AuthShell({ kicker, title, subtitle, children, footer }) {
  return (
    <div className={styles.authPage}>
      {/* animated ambient background */}
      <div className={styles.ambientBg} aria-hidden="true">
        <span className={`${styles.floatShape} ${styles.shape1}`}/>
        <span className={`${styles.floatShape} ${styles.shape2}`}/>
        <span className={`${styles.floatShape} ${styles.shape3}`}/>
      </div>

      <div className={styles.splitContainer}>
        {/* Left: Brand */}
        <div className={styles.brandPanel}>
          <div className={styles.brandInner}>
            <div className={styles.logoMark}>R</div>
            <h1 className={styles.brandTitle}>ResolveDesk</h1>
            <p className={styles.brandTagline}>Enterprise request & blocker management — built for modern teams.</p>
            <div className={styles.brandMeta}>
              <span>Secure · Fast · Enterprise</span>
            </div>
          </div>
        </div>

        {/* Right: Form */}
        <div className={styles.formPanel}>
          <div className={styles.formInner}>
            {kicker && <div className={styles.kicker}>{kicker}</div>}
            {title && <h2 className={styles.formTitle}>{title}</h2>}
            {subtitle && <p className={styles.formSub}>{subtitle}</p>}
            <div className={styles.formCard}>{children}</div>
            {footer && <div className={styles.formFooter}>{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
