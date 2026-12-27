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

// Use the Auth account directory, not visit history, to include a newly registered
// account even before it visits the HUB. Reuse the same private email entries;
// registration pages store only references, never a second copy of the email.
export const REGISTERED_PAGE_SIZE=15;
export async function buildPrivateAccountEmailIndex(auth,checkedAt){
 if(!Number.isSafeInteger(checkedAt)||checkedAt<1)throw new Error("Invalid synchronization time");
 const entries=Object.create(null),seen=new Set(),tokens=new Set(),registered=[];
 let pageToken;
 do {
  const result=await auth.listUsers(1000,pageToken);
  if(!Array.isArray(result?.users)||result.users.length>1000)throw new Error("Invalid Auth account page");
  for(const user of result.users){
   if(!validUid(user?.uid)||seen.has(user.uid))throw new Error("Invalid or duplicate Auth account");
   seen.add(user.uid);
   if(user.disabled||!validEmail(user.email)||!Array.isArray(user.providerData)||!user.providerData.length)continue;
   const parsed=Date.parse(user.metadata?.creationTime||"");
   const createdAt=Number.isSafeInteger(parsed)&&parsed>0&&parsed<=checkedAt?parsed:0;
   entries[user.uid]={email:user.email,verified:user.emailVerified===true,createdAt,checkedAt};
   registered.push({uid:user.uid,createdAt});
  }
  pageToken=result.pageToken;
  if(pageToken!==undefined&&(typeof pageToken!=="string"||!pageToken||tokens.has(pageToken)))throw new Error("Invalid Auth account pagination");
  if(pageToken)tokens.add(pageToken);
 }while(pageToken);
 registered.sort((a,b)=>b.createdAt-a.createdAt||a.uid.localeCompare(b.uid));
 const registeredPages=Object.create(null);
 for(let start=0;start<registered.length;start+=REGISTERED_PAGE_SIZE)registeredPages["p"+Math.floor(start/REGISTERED_PAGE_SIZE)]={updatedAt:checkedAt,uids:registered.slice(start,start+REGISTERED_PAGE_SIZE).map(x=>x.uid)};
 return {updatedAt:checkedAt,entries,registeredSummary:{updatedAt:checkedAt,count:registered.length,pageSize:REGISTERED_PAGE_SIZE},registeredPages};
}
