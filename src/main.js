(() => {
  const W=960,H=540;
  class AstraScene extends Phaser.Scene {
    constructor(){super("AstraScene")}
    create(){
      this.physics.world.setBounds(0,0,W,H);this.cameras.main.setBounds(0,0,W,H);this.makeTextures();
      this.add.image(W/2,H/2,"sky").setScrollFactor(0);
      this.add.text(28,20,"ASTRA  /  忘れられた森",{fontFamily:"serif",fontSize:"19px",color:"#f5e9c9",stroke:"#17264a",strokeThickness:4});
      this.add.text(30,49,"星の継承者",{fontSize:"13px",color:"#c8d9ff"});
      this.ground=this.add.rectangle(W/2,500,W,80,0x233d45).setStrokeStyle(2,0x8ebc9d);this.physics.add.existing(this.ground,true);
      for(let i=0;i<26;i++)this.add.circle(i*42,465+(i%3)*8,3,0x9ac7a7,.65);
      this.player=this.physics.add.sprite(150,420,"hero").setDepth(5).setCollideWorldBounds(true);this.player.setSize(34,76).setOffset(15,10);
      this.physics.add.collider(this.player,this.ground);this.cursors=this.input.keyboard.createCursorKeys();this.keys=this.input.keyboard.addKeys("A,D,J,K,SPACE");
      this.playerHp=100;this.enemyHp=60;this.facing=1;this.lastAttack=0;this.skillReady=true;
      this.enemy=this.physics.add.sprite(690,425,"slime").setDepth(4).setCollideWorldBounds(true);this.enemy.setSize(44,38);this.physics.add.collider(this.enemy,this.ground);this.enemy.setVelocityX(-35);
      this.enemyHpText=this.add.text(650,350,"森のスライム  ♥ 60",{fontSize:"15px",color:"#fff",stroke:"#17301f",strokeThickness:3});
      this.hud=this.add.text(28,82,"",{fontSize:"17px",color:"#fff",stroke:"#17264a",strokeThickness:4});
      this.add.text(W-24,22,"A/D・←/→ 移動   SPACE ジャンプ   J 攻撃   K 星砕き",{fontSize:"12px",color:"#e4eaff"}).setOrigin(1,0);
      this.attackZone=this.add.rectangle(0,0,74,54,0x9bd9ff,.22).setVisible(false);this.physics.add.existing(this.attackZone);this.attackZone.body.setAllowGravity(false);this.attackZone.body.setEnable(false);
      this.physics.add.overlap(this.attackZone,this.enemy,()=>this.hitEnemy(18));
      this.physics.add.overlap(this.player,this.enemy,()=>{if(this.time.now>(this.lastHurt||0)+900){this.playerHp=Math.max(0,this.playerHp-10);this.lastHurt=this.time.now;this.updateHud()}});
      this.input.on("pointerdown",p=>{if(p.y>H*.72){this.player.setVelocityX(p.x<W/2?-190:190);this.time.delayedCall(220,()=>this.player.setVelocityX(0))}else this.attack()});
      this.add.text(28,510,"DEMO 01  •  FORGOTTEN FOREST",{fontSize:"10px",color:"#a9c6b2"}).setDepth(10);this.updateHud();
    }
    makeTextures(){
      const g=this.make.graphics({x:0,y:0,add:false});
      g.fillGradientStyle(0x101d49,0x1c3b71,0x6e9bc7,0x263f68,1);g.fillRect(0,0,W,H);
      for(let i=0;i<100;i++){g.fillStyle(0xffffff,Math.random()*.65+.15);g.fillCircle(Math.random()*W,Math.random()*H,Math.random()*1.8+.3)}
      g.generateTexture("sky",W,H);g.clear();
      g.fillStyle(0x17264a);g.fillRoundedRect(14,38,66,76,18);g.fillStyle(0xf1f4ff);g.fillRoundedRect(20,42,54,66,15);
      g.fillStyle(0x9fc9ff);g.fillRoundedRect(13,88,68,43,10);g.fillStyle(0xf3d99b);g.fillTriangle(17,92,48,132,79,92);
      g.fillStyle(0xe8efff);g.fillCircle(47,29,24);g.fillStyle(0xc4d8f7);g.fillTriangle(25,25,29,0,49,18);g.fillTriangle(45,18,71,2,65,30);
      g.fillStyle(0x4973bb);g.fillCircle(39,31,3);g.fillCircle(56,31,3);g.lineStyle(3,0x21345d);g.lineBetween(39,43,55,43);
      g.fillStyle(0x9edfff);g.fillRoundedRect(74,49,9,92,4);g.fillStyle(0xffe5a2);g.fillTriangle(78,18,67,52,89,52);g.fillStyle(0x4d8ce5);g.fillTriangle(78,23,74,49,82,49);
      g.generateTexture("hero",100,150);g.clear();
      g.fillStyle(0x397b67);g.fillEllipse(28,30,52,45);g.fillStyle(0x83d8a7);g.fillEllipse(28,24,38,32);g.fillStyle(0xffffff);g.fillCircle(19,23,7);g.fillCircle(37,23,7);g.fillStyle(0x173b36);g.fillCircle(20,24,3);g.fillCircle(36,24,3);g.fillStyle(0x214a40);g.fillEllipse(28,39,12,5);g.generateTexture("slime",56,50);g.destroy();
    }
    update(){
      if(!this.player||!this.player.active)return;
      const left=this.cursors.left.isDown||this.keys.A.isDown,right=this.cursors.right.isDown||this.keys.D.isDown;
      if(left){this.player.setVelocityX(-210);this.facing=-1}else if(right){this.player.setVelocityX(210);this.facing=1}else this.player.setVelocityX(0);
      if((Phaser.Input.Keyboard.JustDown(this.cursors.up)||Phaser.Input.Keyboard.JustDown(this.keys.SPACE))&&this.player.body.blocked.down)this.player.setVelocityY(-440);
      if(Phaser.Input.Keyboard.JustDown(this.keys.J))this.attack();if(Phaser.Input.Keyboard.JustDown(this.keys.K))this.starSkill();
      this.attackZone.setPosition(this.player.x+this.facing*54,this.player.y+5);
      if(this.enemy&&this.enemy.active){if(this.enemy.x<620)this.enemy.setVelocityX(35);if(this.enemy.x>770)this.enemy.setVelocityX(-35);this.enemyHpText.setPosition(this.enemy.x-70,this.enemy.y-62)}
    }
    attack(){if(this.time.now<this.lastAttack+320)return;this.lastAttack=this.time.now;this.attackZone.body.setEnable(true);this.attackZone.setVisible(true);this.time.delayedCall(110,()=>{this.attackZone.body.setEnable(false);this.attackZone.setVisible(false)});this.player.setTint(0xd7efff);this.time.delayedCall(100,()=>this.player.clearTint())}
    starSkill(){if(!this.skillReady)return;this.skillReady=false;const beam=this.add.circle(this.player.x+this.facing*100,this.player.y,48,0x9ce7ff,.55).setDepth(8);this.tweens.add({targets:beam,scale:2.2,alpha:0,duration:360,onComplete:()=>beam.destroy()});if(this.enemy&&this.enemy.active&&Math.abs(this.enemy.x-this.player.x)<280)this.hitEnemy(35);this.time.delayedCall(2200,()=>this.skillReady=true)}
    hitEnemy(damage){if(!this.enemy||!this.enemy.active||this.time.now<(this.enemyLastHit||0)+250)return;this.enemyLastHit=this.time.now;this.enemyHp=Math.max(0,this.enemyHp-damage);this.enemy.setTint(0xffffff);this.time.delayedCall(100,()=>{if(this.enemy&&this.enemy.active)this.enemy.clearTint()});this.enemyHpText.setText("森のスライム  ♥ "+this.enemyHp);if(this.enemyHp<=0){this.enemy.destroy();this.enemyHpText.setText("討伐成功！");this.add.text(480,250,"FOREST CLEAR",{fontSize:"34px",color:"#fff0b8",stroke:"#25375f",strokeThickness:6}).setOrigin(.5).setDepth(20);this.add.text(480,294,"星晶石 +20",{fontSize:"20px",color:"#bdeaff"}).setOrigin(.5).setDepth(20)}}
    updateHud(){if(this.hud)this.hud.setText("HP  "+"♥".repeat(Math.ceil(this.playerHp/20))+"♡".repeat(5-Math.ceil(this.playerHp/20))+"     星力  ✦")}
  }
  const config={type:Phaser.AUTO,parent:"game",width:W,height:H,backgroundColor:"#101d49",physics:{default:"arcade",arcade:{gravity:{y:1000},debug:false}},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[AstraScene]};
  const game=new Phaser.Game(config);
  document.getElementById("start-button").addEventListener("click",()=>document.getElementById("overlay").classList.add("hidden"));
})();