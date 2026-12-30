// Small decisions of the ending, without a picture or a page (tools/winter-ending-test.mjs).
// Who is left of the four at the door: their places in the row. Before the finale was played (a look at a single picture) all four.
export const standing=row=>row.length?row.map((e,i)=>e.alive?i:-1).filter(i=>i>=0):[0,1,2,3];
