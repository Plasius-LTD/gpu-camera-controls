import {test} from "node:test";
import assert from "node:assert/strict";
import {createDirectedGestures} from "../src/gestures.js";
const p=(x=0,y=0)=>({x,y});
for(const mode of ["touch","mouse"]){
  test(mode+" tap, hold, steer and short vertical actions",()=>{
    const g=createDirectedGestures();
    const down=()=>g.begin(0,p(),0,mode);
    down();assert.equal(g.end(0,p(),50).type,"interact");
    down();assert.equal(g.sample(269),undefined);
    assert.deepEqual(g.sample(270),{forward:1,right:0});
    g.update(0,p(60,80),310);
    assert.deepEqual(g.sample(320),{forward:-.8,right:.6});
    assert.equal(g.end(0,p(60,80),340),undefined);
    down();assert.equal(g.end(0,p(0,-50),150).type,"rise");
    down();assert.equal(g.end(0,p(0,50),150).type,"crouch");
  });
  test(mode+" secondary actions, no reverse or repeated steps",()=>{
    const g=createDirectedGestures();
    function pair(panel=false){
      g.begin(1,p(),0,mode==="mouse"?"secondary":"touch",panel);
      if(mode==="touch")g.begin(2,p(40),10,"touch");
    }
    function finish(y,t){
      const a=g.end(1,p(0,y),t);
      if(mode==="mouse")return a;
      assert.equal(a,undefined);
      return g.end(2,p(40,y),t+5);
    }
    for(const [y,action] of [[0,"context"],[-50,"jump-back"],[50,"about-face"]]){
      pair();assert.equal(finish(y,150).type,action);
      pair(true);assert.equal(finish(y,150),undefined);
    }
    pair();assert.equal(g.sample(550),undefined);
    assert.equal(g.update(1,p(60),551).type,"look");
    assert.equal(finish(0,600),undefined);
    pair(true);assert.equal(g.update(1,p(60),90).type,"look");
    assert.equal(finish(0,100),undefined);
  });
}
test("ambiguous, late, cancelled and panel-owned sequences are inert",()=>{
 const g=createDirectedGestures();
 g.begin(1,p(),0);g.begin(2,p(),5);g.end(1,p(0,45),120);
 assert.equal(g.end(2,p(),135),undefined);
 g.begin(1,p(),0);g.begin(2,p(),5);g.end(1,p(),50);
 assert.equal(g.end(2,p(),70,true),undefined);
 g.begin(1,p(),0,"touch",true);assert.equal(g.sample(500),undefined);
 assert.equal(g.end(1,p(),510),undefined);
 g.begin(1,p(),0);g.begin(2,p(),400);g.end(1,p(),450);
 assert.equal(g.end(2,p(),470),undefined);
 g.begin(1,p(),0);g.update(1,p(60),40);assert.equal(g.end(1,p(),100),undefined);
 g.begin(1,p(),0);g.update(1,p(),50);assert.equal(g.end(1,p(),10),undefined);
 g.begin(1,p(),0);g.begin(2,p(),1);g.begin(3,p(),2);
 assert.equal(g.sample(600),undefined);
 g.reset();assert.equal(g.end(1,p(),800),undefined);
 assert.equal(g.begin(4,p(NaN),900),false);
});
test("captured scrolling can transfer to look but never activates the world",()=>{
 const g=createDirectedGestures();
 g.begin(0,p(),0,"mouse",true);
 assert.equal(g.end(0,p(),100).type,"surface");
 g.begin(1,p(),0,"touch",true);
 g.update(1,p(0,55),130);
 g.begin(2,p(20,55),560,"touch",true);
 assert.equal(g.update(1,p(5,55),580).type,"look");
 assert.equal(g.end(1,p(5,55),600),undefined);
 assert.equal(g.end(2,p(20,55),620),undefined);
});
test("overflow quarantines contacts through final lift, including later arrivals",()=>{
 const g=createDirectedGestures();
 for(const id of [1,2,3])g.begin(id,p(),id);
 for(const id of [1,2])assert.equal(g.end(id,p(),10+id),undefined);
 assert.equal(g.begin(4,p(),15),false);
 assert.equal(g.sample(400),undefined);
 g.end(3,p(),401,true);
 assert.equal(g.begin(5,p(),402),false);
 for(const id of [4,5])assert.equal(g.end(id,p(),404+id),undefined);
 assert.equal(g.begin(6,p(),410),true);
 assert.equal(g.end(6,p(),420).type,"interact");
});
