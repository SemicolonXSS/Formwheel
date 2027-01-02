// Lower revision count, then move count, then authenticated RTDB server finish time.
// Call only after both players have an immutable valid finished result.
export function compareLawDuel(a,b){return Math.sign((a.revisions-b.revisions)||(a.moves-b.moves)||(a.finishedAt-b.finishedAt));}
