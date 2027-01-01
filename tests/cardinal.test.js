import { test } from "node:test";
import assert from "node:assert/strict";
import {createCardinalGestures} from "../src/gestures.js";

for (const kind of ["touch","secondary"]) {
  function press(panel=false){
    const g=createCardinalGestures();
    g.begin(1,{x:0,y:0},0,kind,panel);
    if(kind==="touch")g.begin(2,{x:50,y:0},40,kind,panel);
    return g;
  }
  function finish(g,x,y,at,other=x){
    const first=g.end(1,{x,y},at);
    if(kind==="secondary")return first;
    assert.equal(first,undefined);
    return g.end(2,{x:50+other,y},at+10);
  }
  test(kind+" short stroke waits for release and never also pans",()=>{
    for(const [x,y,action] of [[-48,0,"turn-left"],[48,0,"turn-right"],[0,-48,"about-face"],[0,48,"jump-back"],[0,0,"context"]]){
      const g=press();
      assert.equal(g.update(1,{x,y},65),undefined);
      if(kind==="touch")assert.equal(g.update(2,{x:x+50,y},70),undefined);
      assert.equal(finish(g,x,y,110)?.type,action);
      assert.equal(finish(g,x,y,150),undefined);
    }
  });
  test(kind+" hold, panel ownership, cancellation and ambiguous diagonal",()=>{
    const g=press();
    assert.equal(g.sample(275),undefined);
    assert.equal(g.update(1,{x:70,y:0},310).type,"look");
    assert.equal(finish(g,70,0,340),undefined);
    const pane=press(true);
    assert.equal(pane.update(1,{x:70,y:0},90).type,"look");
    assert.equal(finish(pane,70,0,100),undefined);
    assert.equal(finish(press(true),0,80,100),undefined);
    assert.equal(finish(press(),45,45,100),undefined);
    assert.equal(finish(press(),30,0,120),undefined);
    assert.equal(finish(press(),60,0,280),undefined);
    const cancelled=press();
    cancelled.end(1,{x:50,y:0},80,true);
    assert.equal(finish(cancelled,50,0,90),undefined);
    if(kind==="touch")assert.equal(finish(press(),60,0,110,-60),undefined);
  });
}
