import {test} from "node:test";
import assert from "node:assert/strict";
import {createSteeringGestures} from "../src/gestures.js";

for(const kind of ["mouse","touch"]) {
  test(kind+" walks forward, steers smoothly from the initial contact and stops on release",()=>{
    const g=createSteeringGestures();
    g.begin(7,{x:100,y:100},0,kind);
    assert.equal(g.sample(269),undefined);
    assert.deepEqual(g.sample(270),{forward:1,turn:0});
    for(const [i,dx] of [13,14,30,53,93,135,-53,0].entries()){
      g.update(7,{x:100+dx,y:260},300+i);
      const intent=g.sample(300+i);
      assert.equal(intent.forward,1);
      assert.equal("right" in intent,false);
      const t=intent.turn;
      if(dx===14)assert.ok(t>0 && t<0.001);
      else if(dx===30)assert.ok(t>0.05 && t<0.25);
      else assert.equal(t,Math.abs(dx)<=13?0:dx>=93?1:Math.sign(dx)*0.5);
    }
    assert.equal(g.end(7,{x:100,y:260},400),undefined);
    assert.equal(g.sample(450),undefined);
  });
  test(kind+" turn rate is independent of update frequency in both directions",()=>{
    for(const hz of [30,60,120])for(const sign of [-1,1]){
      const g=createSteeringGestures();
      g.begin(7,{x:100,y:100},0,kind);
      g.update(7,{x:100+sign*53,y:100},300);
      let heading=0;
      for(let i=0;i<hz;i++)heading+=g.sample(300+i*1000/hz).turn*Math.PI/hz;
      assert.ok(Math.abs(heading-sign*Math.PI/2)<1e-12);
      g.reset();
      assert.equal(g.sample(1400),undefined);
    }
  });
}
test("focus, contact handoff and secondary gestures do not leak walking",()=>{
  const g=createSteeringGestures();
  g.begin(1,{x:0,y:0},0,"touch",true);
  assert.equal(g.sample(300),undefined);
  g.reset();
  g.begin(1,{x:0,y:0},0);
  assert.equal(g.sample(300).forward,1);
  g.begin(2,{x:70,y:0},305);
  assert.equal(g.sample(310),undefined);
  assert.equal(g.update(2,{x:140,y:0},315).type,"look");
  g.end(1,{x:0,y:0},320);
  assert.equal(g.end(2,{x:140,y:0},323),undefined);
  g.begin(1,{x:0,y:0},400,"secondary");
  assert.equal(g.end(1,{x:0,y:40},475).type,"jump-back");
});
