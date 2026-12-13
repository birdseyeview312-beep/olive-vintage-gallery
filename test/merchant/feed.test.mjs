import test from "node:test";
import assert from "node:assert/strict";
import { productItem, feedXML } from "../../api/merchant-feed.mjs";
const approved={condition:"used",identifier_exists:false};
const p={id:"009aff02-df90-488e-98d7-104f9761b11d",title:"Test & <glass>",description:"A test object",category:"Marbles & Paperweights",status:"available",inquire_only:false,price:15,condition:"Pre-owned - Excellent",images:["https://images.whatnot.com/example.jpg"],shipping_weight_oz:16,shipping_length_in:6,shipping_width_in:6,shipping_height_in:6};
test("feed stays empty unless product approved",()=>{assert.equal(productItem(p,null),"");assert.equal(productItem({...p,inquire_only:true},approved),"");assert.equal(productItem({...p,status:"sold"},approved),"");assert.equal(productItem({...p,shipping_weight_oz:null},approved),"");assert.equal(productItem(p,{condition:"used"}),"");});
test("eligible record contains escaped attributes",()=>{const item=productItem(p,approved);assert.match(item,/<g:title>Test &amp; &lt;glass&gt;<\/g:title>/);assert.match(item,/<g:price>15.00 USD<\/g:price>/);assert.match(item,/<g:shipping_weight>1 lb<\/g:shipping_weight>/);assert.match(item,/<g:identifier_exists>no<\/g:identifier_exists>/);assert.match(feedXML([item]),/xmlns:g="http:\/\/base.google.com\/ns\/1.0"/);assert.doesNotMatch(feedXML([]),/<item>/);});
