// Dev/testing helper: mint a Firebase ID token for a user WITHOUT their password.
// Uses the Firebase Admin SDK custom-token flow + Identity Toolkit REST exchange.
// Usage:
//   node scripts/get-token.js <email>            -> prints ID token for existing Firebase user
//   node scripts/get-token.js --create <email>   -> creates the Firebase user if missing, then prints ID token
// Requires backend/secrets/firebase-service-account.json and frontend/.env (VITE_FIREBASE_API_KEY).
const admin = require('firebase-admin')
const fs = require('fs')
const path = require('path')

const saPath = path.join(__dirname, '..', 'backend', 'secrets', 'firebase-service-account.json')
const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'))
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(sa) })

// read web API key from frontend/.env
const envTxt = fs.readFileSync(path.join(__dirname, '..', 'frontend', '.env'), 'utf8')
const apiKey = (envTxt.match(/VITE_FIREBASE_API_KEY=(.+)/) || [])[1].trim()

async function exchange(customToken) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: customToken, returnSecureToken: true }) }
  )
  const data = await res.json()
  if (!res.ok) throw new Error(JSON.stringify(data))
  return data.idToken
}

async function main() {
  const args = process.argv.slice(2)
  const create = args.includes('--create')
  const email = args.find(a => !a.startsWith('--'))
  if (!email) { console.error('usage: node scripts/get-token.js [--create] <email>'); process.exit(1) }

  let uid
  try {
    const u = await admin.auth().getUserByEmail(email)
    uid = u.uid
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e
    if (!create) { console.error(`Firebase user not found: ${email} (use --create)`); process.exit(2) }
    const u = await admin.auth().createUser({ email, emailVerified: true, displayName: email.split('@')[0] })
    uid = u.uid
    console.error(`created Firebase user ${email} uid=${uid}`)
  }

  const custom = await admin.auth().createCustomToken(uid)
  const idToken = await exchange(custom)
  console.log(idToken)
}

main().catch(e => { console.error('ERR', e.message); process.exit(1) })
