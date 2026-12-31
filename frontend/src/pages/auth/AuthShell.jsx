import { ShieldCheck, Clock, Layers } from 'lucide-react'
import styles from './LoginPage.module.css'

const PILLARS = [
  { icon: ShieldCheck, title: 'Role-Isolated Access', text: 'Company-scoped workspaces with verified enterprise permissions' },
  { icon: Clock,       title: 'Live SLA Governance',  text: 'Automated response targets, escalations, and full audit trails' },
  { icon: Layers,      title: 'Unified Blocker Hub',  text: 'Requests, attachments, voice notes, and impact tracking in one desk' },
]

/**
 * Royal enterprise split-screen auth scene:
 * Left: Midnight Navy architectural showcase with subtle champagne gold accents
 * Right: Elevated ivory/white glass card with smooth entrance transitions
 */
export default function AuthShell({ kicker, title, subtitle, children, footer }) {
  return (
    <div className={styles.authPage}>
      {/* Animated ambient royal background */}
      <div className={styles.ambientBg} aria-hidden="true">
        <div className={styles.gridOverlay}/>
        <span className={`${styles.floatShape} ${styles.shape1}`}/>
        <span className={`${styles.floatShape} ${styles.shape2}`}/>
        <span className={`${styles.floatShape} ${styles.shape3}`}/>
      </div>

      <div className={styles.splitContainer}>
        {/* Left: Royal Brand Showcase */}
        <aside className={styles.brandPanel}>
          <div className={styles.brandInner}>
            <div className={styles.brandTopBadge}>
              <span className={styles.badgeDot}/>
              Enterprise Support Suite
            </div>

            <div className={styles.logoLockup}>
              <div className={styles.logoMark}>
                <span>R</span>
              </div>
              <div>
                <h1 className={styles.brandTitle}>ResolveDesk</h1>
                <div className={styles.brandSubMark}>Corporate Resolution Platform</div>
              </div>
            </div>

            <p className={styles.brandTagline}>
              Precision request management, blocker intelligence, and SLA accountability — crafted for organizations that value clarity and speed.
            </p>

            <div className={styles.pillars}>
              {PILLARS.map(({ icon: Icon, title: pTitle, text }, idx) => (
                <div
                  key={pTitle}
                  className={styles.pillar}
                  style={{ animationDelay: `${0.32 + idx * 0.1}s` }}
                >
                  <div className={styles.pillarIcon}>
                    <Icon size={17}/>
                  </div>
                  <div>
                    <div className={styles.pillarTitle}>{pTitle}</div>
                    <div className={styles.pillarText}>{text}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.brandMeta}>
              <span>Zero-Trust Security</span>
              <span className={styles.metaSep}/>
              <span>Audit Ready</span>
              <span className={styles.metaSep}/>
              <span>Multi-Company</span>
            </div>
          </div>
        </aside>

        {/* Right: Auth Card Panel */}
        <main className={styles.formPanel}>
          <div className={styles.formInner}>
            <div className={styles.mobileBrand}>
              <div className={styles.mobileLogoMark}>R</div>
              <span>ResolveDesk</span>
            </div>

            {kicker && <div className={styles.kicker}>{kicker}</div>}
            {title && <h2 className={styles.formTitle}>{title}</h2>}
            {subtitle && <p className={styles.formSub}>{subtitle}</p>}

            <div className={styles.formCard}>{children}</div>

            {footer && <div className={styles.formFooter}>{footer}</div>}
          </div>
        </main>
      </div>
    </div>
  )
}
