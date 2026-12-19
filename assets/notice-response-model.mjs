export const REACTIONS = {like:"👍 좋아요", celebrate:"🎉 축하", idea:"💡 제안", question:"❓ 질문"};
export const WINDOW_MS = 30000;
export const keyFor = (uid, now) => uid + ":" + (now - now % WINDOW_MS);
export function operator(claims = {}) {
  return claims.admin === true || claims.producer === true || (claims.email === "not404spam@gmail.com" && claims.email_verified === true);
}
export function eligibleNotice(record) {
  return !!record && typeof record.message === "string" && record.message.trim().length > 0 && record.message.length <= 500 && ["notice","urgent","event"].includes(record.type) && Number.isFinite(record.createdAt) && (!record.target || record.target === "*" || record.target === "/Formwheel");
}
export function cleanMessage(value) {
  const text = String(value).trim();
  if (!text || text.length > 500 || /(https?:\/\/|www\.)/i.test(text)) throw Error("1~500자, 링크 없이 작성해 주세요.");
  return text;
}
export function threadRows(posts={}, official={}) {
  const entries=Object.entries(posts).filter(([,p])=>p && !p.deleted && typeof p.text==="string");
  const ordered=entries.sort((a,b)=>a[1].at-b[1].at);
  return ordered.filter(([,p])=>p.parent==="root").map(([id,p])=>({id,p,answer:official[id],replies:ordered.filter(([,v])=>v.parent===id)}));
}
export function unreadAnswers(posts={}, answers={}, uid, seen={}) {
  return Object.entries(answers).filter(([id,a])=>!posts[id]?.deleted && posts[id]?.uid===uid && a?.at>(seen[id]||0));
}
