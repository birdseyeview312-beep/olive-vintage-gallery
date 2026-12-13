import test from "node:test";
import assert from "node:assert/strict";
import {displayTitle,pieceSEO} from "../../product-seo.mjs";
test("title casing preserves source identity and mixed case",()=>{
 assert.equal(displayTitle("TREY CORNETTE SIGNED PAPERWEIGHT"),"Trey Cornette Signed Paperweight");
 assert.equal(displayTitle("Lalique Amber Crystal Caroline Turtle"),"Lalique Amber Crystal Caroline Turtle");
 assert.equal(displayTitle("UV GLASS XL"),"UV Glass XL");
});
test("bare measurements are not assigned units",()=>{
 const p={title:"Jeremy driskel signed, contemporary marble",description:"2.68",category:"Marbles & Paperweights",condition:"Pre-owned - Excellent"};
 const a=pieceSEO(p);
 assert.match(a.description,/Listing note: 2\.68/);
 assert.doesNotMatch(a.description,/inch|diameter|Maker:/i);
 assert.match(a.meta,/Jeremy Driskel/);
 assert.ok(a.meta.length<=160);
});
test("listing fields preserved and no guessed maker",()=>{
 const a=pieceSEO({title:"TREY CORNETTE SIGNED PAPERWEIGHT",description:"TREY CORNETTE 2020",category:"Marbles & Paperweights"});
 assert.match(a.description,/TREY CORNETTE 2020/);
 assert.doesNotMatch(a.description,/Maker:/);
});
