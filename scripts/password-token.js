// Mint a Firebase ID token via email/password sign-in (Identity Toolkit REST)
const fs = require('fs'), path = require('path')
const envTxt = fs.readFileSync(path.join(__dirname,'..','frontend','.env'),'utf8')
const apiKey = (envTxt.match(/VITE_FIREBASE_API_KEY=(.+)/)||[])[1].trim()
async function main(){
  const [email,password]=process.argv.slice(2)
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email,password,returnSecureToken:true})})
  const d=await res.json()
  if(!res.ok){console.error(JSON.stringify(d));process.exit(1)}
  console.log(d.idToken)
}
main()
