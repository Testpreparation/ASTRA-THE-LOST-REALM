(() => {
  const W=960,H=540, SAVE_KEY="astra_save_v1";
  const companions=[
    {id:"alicia",name:"アリシア",title:"光の騎士",role:"タンク",color:0xf2d88b,desc:"仲間を守る防御役"},
    {id:"lilia",name:"リリア",title:"炎の魔法使い",role:"魔法攻撃",color:0xf08a55,desc:"遠距離から炎魔法"},
    {id:"philia",name:"フィリア",title:"水と光の聖女",role:"回復",color:0x8ed9ed,desc:"パーティのHPを回復"},
    {id:"serena",name:"セレナ",title:"風の弓使い",role:"遠距離攻撃",color:0x9bd6a6,desc:"風の矢で敵を攻撃"}
  ];
  const saved=(()=>{try{return JSON.parse(localStorage.getItem(SAVE_KEY)||"{}")}catch{return {}}})();
  const state={party:Array.isArray(saved.party)?saved.party:["alicia","lilia","philia"],difficulty:saved.difficulty||"normal",crystals:saved.crystals||0,cleared:!!saved.forestCleared};
  const save=()=>localStorage.setItem(SAVE_KEY,JSON.stringify({...state}));
  const overlay=document.getElementById("overlay"),panel=document.querySelector(".panel");
  const showParty=()=>{
    panel.innerHTML='<p class="eyebrow">THE STAR HEIR\'S COMPANIONS</p><h1 class="menu-title">仲間を編成</h1><p>主人公と一緒に冒険する仲間を最大3人選択できます。</p><div class="party-grid">'+companions.map(c=>'<label class="party-card"><input type="checkbox" value="'+c.id+'" '+(state.party.includes(c.id)?"checked":"")+'><span class="orb" style="--orb:#'+c.color.toString(16).padStart(6,"0")+'"></span><span class="party-name">'+c.name+'</span><small>'+c.title+' ・ '+c.role+'</small><small>'+c.desc+'</small></label>').join("")+'</div><div class="settings-row"><label>難易度 <select id="difficulty"><option value="easy">EASY</option><option value="normal">NORMAL</option><option value="hard">HARD</option></select></label><span class="crystal-count">✦ '+state.crystals+' 星晶石</span></div><p id="party-error" class="form-error"></p><button id="begin-adventure" class="primary">この編成で冒険する</button>';
    panel.querySelector("#difficulty").value=state.difficulty;
    panel.querySelector("#begin-adventure").addEventListener("click",()=>{
      const selected=[...panel.querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value);
      if(selected.length>3){panel.querySelector("#party-error").textContent="仲間は3人まで編成できます。";return}
      state.party=selected;state.difficulty=panel.querySelector("#difficulty").value;save();
      overlay.classList.add("hidden");game.scene.start("AstraScene",{party:state.party,difficulty:state.difficulty});
    });
  };
  document.getElementById("start-button").addEventListener("click",showParty);
  class AstraScene extends Phaser.Scene{
    constructor(){super("AstraScene")}
    init(data){this.partyIds=data.party||state.party;this.difficulty=data.difficulty||state.difficulty}
    create(){
      this.physics.world.setBounds(0,0,W,H);this.cameras.main.setBounds(0,0,W,H);this.makeTextures();
      this.add.image(W/2,H/2,"sky").setScrollFactor(0);
      this.add.rectangle(110,365,190,270,0x172c43,.45);this.add.rectangle(835,350,230,300,0x172c43,.42);
      for(let i=0;i<9;i++){this.add.rectangle(80+i*105,420-(i%3)*18,8,90,0x315c50,.55);this.add.circle(80+i*105,365-(i%3)*18,30,0x356b59,.55)}
      this.add.text(28,18,"ASTRA  /  忘れられた森",{fontFamily:"serif",fontSize:"19px",color:"#f5e9c9",stroke:"#17264a",strokeThickness:4});
      this.add.text(30,47,"星の継承者と仲間たち",{fontSize:"13px",color:"#c8d9ff"});
      this.ground=this.add.rectangle(W/2,500,W,80,0x233d45).setStrokeStyle(2,0x8ebc9d);this.physics.add.existing(this.ground,true);
      for(let i=0;i<26;i++)this.add.circle(i*42,465+(i%3)*8,3,0x9ac7a7,.65);
      this.player=this.physics.add.sprite(150,420,"hero").setDepth(5).setCollideWorldBounds(true);this.player.setSize(34,76).setOffset(15,10);this.physics.add.collider(this.player,this.ground);
      this.cursors=this.input.keyboard.createCursorKeys();this.keys=this.input.keyboard.addKeys("A,D,J,K,SPACE");
      this.playerHp=100;this.maxHp=100;this.facing=1;this.lastAttack=0;this.skillReady=true;this.lastHurt=0;this.enemyHp=this.difficulty==="easy"?100:this.difficulty==="hard"?190:140;
      this.enemy=this.physics.add.sprite(720,425,"slime").setDepth(4).setCollideWorldBounds(true);this.enemy.setSize(44,38);this.physics.add.collider(this.enemy,this.ground);this.enemy.setVelocityX(-32);
      this.enemyHpText=this.add.text(650,350,"森のスライム  ♥ "+this.enemyHp,{fontSize:"15px",color:"#fff",stroke:"#17301f",strokeThickness:3});
      this.hud=this.add.text(28,78,"",{fontSize:"16px",color:"#fff",stroke:"#17264a",strokeThickness:4});
      this.add.text(W-24,20,"A/D・←/→ 移動   SPACE ジャンプ   J 攻撃   K 星砕き",{fontSize:"12px",color:"#e4eaff"}).setOrigin(1,0);
      this.attackZone=this.add.rectangle(0,0,78,58,0x9bd9ff,.22).setVisible(false);this.physics.add.existing(this.attackZone);this.attackZone.body.setAllowGravity(false);this.attackZone.body.setEnable(false);
      this.physics.add.overlap(this.attackZone,this.enemy,()=>this.hitEnemy(22));
      this.physics.add.overlap(this.player,this.enemy,()=>this.takeDamage());
      this.partySprites=[];
      this.partyIds.forEach((id,i)=>{const c=companions.find(x=>x.id===id);if(!c)return;const sprite=this.add.circle(105-i*34,420,17,c.color).setStrokeStyle(3,0xffffff).setDepth(4);const label=this.add.text(sprite.x,390,c.name,{fontSize:"11px",color:"#fff",stroke:"#1a2544",strokeThickness:3}).setOrigin(.5);this.partySprites.push({data:c,sprite,label,lastAction:0})});
      this.add.text(28,510,"DEMO 01  •  FORGOTTEN FOREST",{fontSize:"10px",color:"#a9c6b2"}).setDepth(10);
      this.makeTouchControls();this.updateHud();
      this.events.once("shutdown",()=>{document.getElementById("touch-controls")?.remove()});
    }
    makeTextures(){
      const g=this.make.graphics({x:0,y:0,add:false});g.fillGradientStyle(0x101d49,0x1c3b71,0x6e9bc7,0x263f68,1);g.fillRect(0,0,W,H);
      for(let i=0;i<100;i++){g.fillStyle(0xffffff,Math.random()*.55+.12);g.fillCircle(Math.random()*W,Math.random()*H,Math.random()*1.8+.3)}
      g.generateTexture("sky",W,H);g.clear();
      g.fillStyle(0x17264a);g.fillRoundedRect(14,38,66,76,18);g.fillStyle(0xf1f4ff);g.fillRoundedRect(20,42,54,66,15);g.fillStyle(0x9fc9ff);g.fillRoundedRect(13,88,68,43,10);g.fillStyle(0xf3d99b);g.fillTriangle(17,92,48,132,79,92);g.fillStyle(0xe8efff);g.fillCircle(47,29,24);g.fillStyle(0xc4d8f7);g.fillTriangle(25,25,29,0,49,18);g.fillTriangle(45,18,71,2,65,30);g.fillStyle(0x4973bb);g.fillCircle(39,31,3);g.fillCircle(56,31,3);g.lineStyle(3,0x21345d);g.lineBetween(39,43,55,43);g.fillStyle(0x9edfff);g.fillRoundedRect(74,49,9,92,4);g.fillStyle(0xffe5a2);g.fillTriangle(78,18,67,52,89,52);g.fillStyle(0x4d8ce5);g.fillTriangle(78,23,74,49,82,49);g.generateTexture("hero",100,150);g.clear();
      g.fillStyle(0x397b67);g.fillEllipse(28,30,52,45);g.fillStyle(0x83d8a7);g.fillEllipse(28,24,38,32);g.fillStyle(0xffffff);g.fillCircle(19,23,7);g.fillCircle(37,23,7);g.fillStyle(0x173b36);g.fillCircle(20,24,3);g.fillCircle(36,24,3);g.fillStyle(0x214a40);g.fillEllipse(28,39,12,5);g.generateTexture("slime",56,50);g.destroy();
    }
    makeTouchControls(){
      const root=document.createElement("div");root.id="touch-controls";root.innerHTML='<div class="touch-left"><button data-act="left">◀</button><button data-act="right">▶</button></div><div class="touch-right"><button data-act="jump">↑</button><button data-act="attack">剣</button><button data-act="skill">✦</button></div>';document.getElementById("game-shell").appendChild(root);
      const hold=(btn,down,up)=>{btn.addEventListener("pointerdown",e=>{e.preventDefault();down()});["pointerup","pointercancel","pointerleave"].forEach(ev=>btn.addEventListener(ev,e=>{e.preventDefault();up()}))};
      root.querySelectorAll("button").forEach(b=>{const a=b.dataset.act;hold(b,()=>{this.touchAction=a},()=>{if(this.touchAction===a)this.touchAction=null;if(a==="attack")this.attack();if(a==="skill")this.starSkill();if(a==="jump")this.jump()})});
    }
    jump(){if(this.player.body.blocked.down)this.player.setVelocityY(-440)}
    update(){
      if(!this.player||!this.player.active)return;
      const left=this.cursors.left.isDown||this.keys.A.isDown||this.touchAction==="left",right=this.cursors.right.isDown||this.keys.D.isDown||this.touchAction==="right";
      if(left){this.player.setVelocityX(-210);this.facing=-1}else if(right){this.player.setVelocityX(210);this.facing=1}else this.player.setVelocityX(0);
      if((Phaser.Input.Keyboard.JustDown(this.cursors.up)||Phaser.Input.Keyboard.JustDown(this.keys.SPACE)||this.touchAction==="jump")&&this.player.body.blocked.down)this.jump();
      if(Phaser.Input.Keyboard.JustDown(this.keys.J))this.attack();if(Phaser.Input.Keyboard.JustDown(this.keys.K))this.starSkill();
      this.attackZone.setPosition(this.player.x+this.facing*56,this.player.y+5);
      this.partySprites.forEach((p,i)=>{const tx=this.player.x-45-(i%2)*28,ty=this.player.y+8+(i%2)*18;p.sprite.x=Phaser.Math.Linear(p.sprite.x,tx,.12);p.sprite.y=Phaser.Math.Linear(p.sprite.y,ty,.12);p.label.setPosition(p.sprite.x,p.sprite.y-27);
        if(this.enemy&&this.enemy.active&&Math.abs(this.enemy.x-p.sprite.x)<310&&this.time.now-p.lastAction>2100){p.lastAction=this.time.now;const fx=this.add.circle(this.enemy.x,this.enemy.y-12,10,p.data.color,.8).setDepth(9);this.tweens.add({targets:fx,x:p.sprite.x,y:p.sprite.y-30,scale:.3,alpha:0,duration:280,onComplete:()=>fx.destroy()});this.hitEnemy(p.data.id==="alicia"?8:p.data.id==="philia"?5:16)}
      });
      if(this.enemy&&this.enemy.active){if(this.enemy.x<620)this.enemy.setVelocityX(35);if(this.enemy.x>790)this.enemy.setVelocityX(-35);this.enemyHpText.setPosition(this.enemy.x-70,this.enemy.y-62)}
    }
    takeDamage(){if(this.time.now<this.lastHurt+950)return;this.lastHurt=this.time.now;const reduction=this.partyIds.includes("alicia") ? 0.65 : 1;this.playerHp=Math.max(0,this.playerHp-Math.round((this.difficulty==="hard"?16:this.difficulty==="easy"?7:10)*reduction));this.updateHud();if(this.playerHp<=0)this.showResult(false)}
    attack(){if(this.time.now<this.lastAttack+330)return;this.lastAttack=this.time.now;this.attackZone.body.setEnable(true);this.attackZone.setVisible(true);this.time.delayedCall(120,()=>{this.attackZone.body.setEnable(false);this.attackZone.setVisible(false)});this.player.setTint(0xd7efff);this.time.delayedCall(100,()=>this.player.clearTint())}
    starSkill(){if(!this.skillReady)return;this.skillReady=false;const beam=this.add.circle(this.player.x+this.facing*105,this.player.y,48,0x9ce7ff,.6).setDepth(8);this.tweens.add({targets:beam,scale:2.4,alpha:0,duration:380,onComplete:()=>beam.destroy()});if(this.enemy&&this.enemy.active&&Math.abs(this.enemy.x-this.player.x)<300)this.hitEnemy(38);this.time.delayedCall(2200,()=>this.skillReady=true)}
    hitEnemy(damage){if(!this.enemy||!this.enemy.active||this.time.now<(this.enemyLastHit||0)+180)return;this.enemyLastHit=this.time.now;this.enemyHp=Math.max(0,this.enemyHp-damage);this.enemy.setTint(0xffffff);this.time.delayedCall(100,()=>{if(this.enemy&&this.enemy.active)this.enemy.clearTint()});this.enemyHpText.setText("森のスライム  ♥ "+this.enemyHp);if(this.enemyHp<=0){this.enemy.destroy();this.enemyHpText.setText("討伐成功！");state.crystals+=20;state.cleared=true;save();this.showResult(true)}}
    showResult(win){const box=document.createElement("div");box.className="battle-result";box.innerHTML='<div class="result-card"><p class="eyebrow">'+(win?"DUNGEON CLEAR":"RETREAT")+'</p><h2>'+(win?"森のスライムを討伐！":"力尽きてしまった…")+'</h2><p>'+(win?"星晶石 +20 を獲得しました。":"編成や難易度を見直して再挑戦しよう。")+'</p><button class="primary" id="return-hub">拠点に戻る</button></div>';document.getElementById("game-shell").appendChild(box);box.querySelector("button").addEventListener("click",()=>{box.remove();overlay.classList.remove("hidden");showParty()});this.scene.pause()}
    updateHud(){if(this.hud)this.hud.setText("HP  "+ "♥".repeat(Math.ceil(this.playerHp/20))+"♡".repeat(5-Math.ceil(this.playerHp/20))+"   仲間 "+this.partyIds.length+"/3   ✦ "+state.crystals)}
  }
  const config={type:Phaser.AUTO,parent:"game",width:W,height:H,backgroundColor:"#101d49",physics:{default:"arcade",arcade:{gravity:{y:1000},debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[AstraScene]};
  const game=new Phaser.Game(config);
})();