// Trusted server-only import. Never import from a browser or write raw IDs/emails to logs.
const validUid=uid=>typeof uid==="string"&&uid.length>0&&uid.length<=128&&!/[.#$\[\]/\u0000-\u001f\u007f]/.test(uid);
const validEmail=email=>typeof email==="string"&&email.length<=254&&/^[^\s@]+@[^\s@]+$/.test(email);
export async function buildPrivateVisitorEmailIndex(records,auth,checkedAt){
 if(!Number.isSafeInteger(checkedAt)||checkedAt<1)throw new Error("Invalid synchronization time");
 const uids=[...new Set(records.filter(([uid,v])=>validUid(uid)&&v?.accountType==="account").map(([uid])=>uid))];
 const entries=Object.create(null);
 for(let i=0;i<uids.length;i+=100){
  const batch=uids.slice(i,i+100),requested=new Set(batch);
  const result=await auth.getUsers(batch.map(uid=>({uid})));
  if(!Array.isArray(result?.users)||!Array.isArray(result?.notFound))throw new Error("Incomplete Auth lookup");
  const resolved=new Set();
  for(const user of result.users){
   if(!requested.has(user.uid)||resolved.has(user.uid))throw new Error("Unexpected Auth lookup result");
   resolved.add(user.uid);
   if(!user.disabled&&validEmail(user.email)&&user.providerData?.length>0)entries[user.uid]={email:user.email,verified:user.emailVerified===true};
  }
  for(const missing of result.notFound){if(!requested.has(missing.uid)||resolved.has(missing.uid))throw new Error("Unexpected missing Auth user");resolved.add(missing.uid)}
  if(resolved.size!==batch.length)throw new Error("Incomplete Auth lookup");
 }
 return {updatedAt:checkedAt,entries};
}
