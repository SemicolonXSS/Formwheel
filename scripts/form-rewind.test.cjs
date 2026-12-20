const assert=require("node:assert/strict");
const r=require("../shared/form-rewind.js");
const time=s=>Date.parse(s);
for(const year of [2026,2027,2028,2030]){
 const start=time(year+"-12-21T15:00:00Z"),end=time((year+1)+"-01-01T00:00:00+09:00");
 assert.equal(r.schedule(start-1).open,false);
 assert.equal(r.schedule(start).open,true);
 assert.equal(r.schedule(end-1).open,true);
 assert.equal(r.schedule(end).open,false);
 assert.equal(r.schedule(start).start,start);
 assert.equal(r.selectYear(String(year),start-1),null);
 assert.equal(r.selectYear(String(year),start),year);
 assert.equal(r.selectYear(String(year),end),year);
 assert.equal(r.selectYear(String(year+1),end),null);
}
assert.deepEqual(r.availableYears(time("2026-12-21T14:59:59Z")),[]);
assert.deepEqual(r.availableYears(time("2028-06-01T00:00:00Z")),[2027,2026]);
const sample={schema:1,daily:{"2026-01-02":10,"2026-01-03":4,"2026-02-04":6,"2026-02-30":20,"2027-01-01":90,"2026-12-31":9,"2026-04-03":"12"}};
const rows=r.yearlyRows(sample,2026,time("2026-12-22T00:00:00Z"));
assert.deepEqual(rows,[["2026-01-02",10],["2026-02-04",6]]);
assert.deepEqual(r.monthlyRows(rows),[["2026-01",10],["2026-02",6]]);
assert.deepEqual(r.yearlyRows(null,2026),[]);
assert.equal(r.count(null),null);assert.equal(r.count(0),0);
console.log("FORM REWIND: annual KST boundaries, archive gating, invalid dates and suppressed counts passed.");

const release=time("2026-12-21T15:00:00Z");
assert.deepEqual(r.countdown(release,release-90061000),{days:1,hours:1,minutes:1,seconds:1});
assert.deepEqual(r.countdown(release,release-1),{days:0,hours:0,minutes:0,seconds:1});
assert.deepEqual(r.countdown(release,release),{days:0,hours:0,minutes:0,seconds:0});
assert.deepEqual(r.countdown(release,release+5000),{days:0,hours:0,minutes:0,seconds:0});
console.log("Countdown boundaries passed.");
