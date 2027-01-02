// river84.js
//
// Original chase physics restored.
// Three consecutive 4-second waits share one continuous ride.
//
// Chase deadline          10.0 game seconds
// Yellow bag pickup       11.4 game seconds
// Total ride              12.0 game seconds
// Each wait at 0.3x       13.33 wall-clock seconds
// Maximum simulated polls 112 of 220 per step
//
// Existing integration remains unchanged.
// tick(dt, G.input.steerV)
// -1 left, +1 right. Keep the existing ring deadzone.

(function (root) {
  'use strict';

  const LIMIT=10, END=12, BAG=11.4, SEGMENT=END/3;
  const views=new WeakMap();

  function mission(G,say) {
    function finish(m) {
      const r=m.mailRide, view=views.get(G);
      if (view) view.release(m);

      delete m.mailRide;

      m.gotMail=!!(r && r.tag);
      m.extraMail=!!(m.gotMail && r.bonus);

      if (!m.gotMail && !m.mailFailed) {
        m.mailFailed=true;

        const reason='The skiff got away. Match its wake before time runs out.';

        if (G.debug && typeof G.debug.fail==='function')
          G.debug.fail(reason);
        else if (G.M && typeof G.M.fail==='function')
          G.M.fail(reason);
        else
          G.toast(reason,3);
      }
    }

    function attempt() {
      const retry=[];

      return [
        {t:'do',f:m=>{
          m.gotMail=m.extraMail=m.mailFailed=false;

          m.mailRide={
            t:0,
            shift:0,
            gap:124,
            tag:false,
            bonus:false,
            last:0,
            finish
          };
        }},

        // Only the step index changes at 4s and 8s.
        // The ride clock, steering, camera, runner and bag persist.

        {t:'wait',s:SEGMENT,
          txt:'Tag the red skiff in 10s. Stay in his wake.'},

        {t:'wait',s:SEGMENT,
          txt:'Match his wake to close the gap. After the tag, pull right.'},

        {t:'wait',s:SEGMENT,
          txt:'Once tagged, hold right for the yellow bag.'},

        {t:'do',f:m=>{
          if (m.mailRide) finish(m);
        }},

        {t:'branch',f:m=>{
          // A runner without a native fail hook retries from the dock.

          if (!m.gotMail && !retry.length) {
            retry.push(
              {t:'collect',
                txt:'Missed him. Board the tug to retry.',
                items:[{at:'wharf',label:'RETRY'}]},
              ...attempt()
            );
          }

          return m.gotMail;
        },yes:[],no:retry}
      ];
    }

    return {
      id:'m5river',
      title:'Return Postage',
      poster:'river',
      blurb:'Catch a skiff carrying the Fair payroll.',
      glyph:'P',
      start:'pelican',
      time:17,
      reward:650,

      steps:[
        say(
          ['PROF','A man in a red skiff just picked up the Fair payroll.'],
          ['REMY','He work for the Fair?'],
          ['PROF','As of about three minutes ago, neither does the payroll.']
        ),

        {t:'go',at:'wharf@',r:65,
          txt:'Meet Dizzy at Lafourche Street.'},

        {t:'collect',
          txt:'Board the mail tug on foot.',
          items:[{at:'wharf',label:'MAIL TUG'}]},

        say(
          ['DIZZY','I got the throttle. You stay in his wake. Ten seconds till he gets under the bridge.'],
          ['REMY','What’s in the yellow bag?'],
          ['DIZZY','My summer. Pull right for it after we get him.']
        ),

        {t:'branch',
          f:()=>views.has(G) && !views.get(G).course,

          yes:[
            say(
              ['DIZZY','Channel’s closed. The deckhand got him at the landing.']
            ),

            {t:'collect',
              txt:'Collect the payroll from the deckhand.',
              items:[{at:'wharf',label:'PAYROLL'}]},

            {t:'do',f:m=>{
              m.gotMail=true;
              m.extraMail=false;
            }}
          ],

          no:attempt()
        },

        {t:'go',at:'pelican',r:48,
          txt:'Get the payroll back to the Pelican Room.'},

        {t:'branch',f:m=>m.extraMail,
          yes:[
            say(
              ['DIZZY','You saved my summer. Keep a hundred.']
            ),

            {t:'do',f:m=>{
              if (!m.tipPaid) {
                m.tipPaid=true;
                G.giveMoney(100);
                G.toast('Yellow bag  +$100',2);
              }
            }}
          ],

          no:[
            say(['DIZZY','Well. There goes my summer.'])
          ]
        },

        say(
          ['PROF','The envelopes are wet. The figures are correct.']
        )
      ]
    };
  }

  function create(G,scene,waterY,deckY=0) {
    const T=root.THREE;
    const W=G.W;
    const n=W.T || 32;
    const w=W.MW, h=W.MH;
    const {WATER=0, WHARF=8}=W.TT || {};

    if (!(Number.isInteger(w) &&
          Number.isInteger(h) &&
          waterY<deckY)) {
      throw Error(
        'Expected map dimensions in tiles and water below the wharf.'
      );
    }

    const dock=W.LOC.wharf;
    const pi=Math.PI;

    const cell=(x,z)=>
      x<0 || z<0 || x>=w || z>=h ? -1 : W.tileAt(x,z);

    const wet=(x,z)=>cell(x,z)===WATER;
    const pier=(x,z)=>cell(x,z)===WHARF;

    const clamp=x=>Math.max(0,Math.min(1,x));

    const ink=0x102837;
    const cream=0xf3e6c4;
    const rust=0xb5432e;
    const gold=0xe0a83a;
    const blue=0x2f7fb8;
    const green=0x1f5a45;
    const glass=0x163e50;
    const red=0xf04a32;

    const group=new T.Group();
    const materials=new Set();
    const geometry=new Map();

    const fleet=[];
    const reserved=[];

    let p=[], c=[];

    // ------------------------------------------------------------
    // Vertex-coloured geometry
    // ------------------------------------------------------------

    function tri(a,b,d,color) {
      const rgb=new T.Color(color);

      for (const v of [a,b,d]) {
        p.push(...v);
        c.push(rgb.r,rgb.g,rgb.b);
      }
    }

    function quad(a,b,d,e,color) {
      tri(a,b,d,color);
      tri(a,d,e,color);
    }

    function box(x,y,z,l,H,b,color) {
      const u=l/2, v=b/2;

      const a=[
        [x-u,y,z-v],
        [x+u,y,z-v],
        [x+u,y,z+v],
        [x-u,y,z+v]
      ];

      const top=a.map(q=>[q[0],y+H,q[2]]);

      quad(...top.slice().reverse(),color);
      quad(...a,color);

      a.forEach((q,i)=>{
        const j=(i+1)%4;
        quad(q,top[i],top[j],a[j],color);
      });
    }

    function mesh(key,build) {
      if (!geometry.has(key)) {
        p=[];
        c=[];

        build();

        const g=new T.BufferGeometry();

        g.setAttribute(
          'position',
          new T.Float32BufferAttribute(p,3)
        );

        g.setAttribute(
          'color',
          new T.Float32BufferAttribute(c,3)
        );

        g.computeVertexNormals();
        g.computeBoundingSphere();

        geometry.set(key,g);
      }

      const mat=new T.MeshLambertMaterial({
        vertexColors:true,
        side:T.DoubleSide
      });

      materials.add(mat);

      const obj=new T.Mesh(geometry.get(key),mat);

      obj.name=key;
      group.add(obj);

      return obj;
    }

    // ------------------------------------------------------------
    // Continuous wharf slopes
    // ------------------------------------------------------------

    const banks=new Map();

    for (let z=0;z<h;z++) {
      for (let x=0;x<w;x++) {
        if (!pier(x,z)) continue;

        for (let j=z-1;j<=z+1;j++) {
          for (let i=x-1;i<=x+1;i++) {
            if (!wet(i,j)) continue;

            const key='bank '+(i>>4)+','+(j>>4);

            if (!banks.has(key))
              banks.set(key,new Set());

            banks.get(key).add(j*w+i);
          }
        }
      }
    }

    for (const [key,tiles] of banks) {
      mesh(key,()=>{
        const cuts=[0,12,n-12,n];

        for (const k of tiles) {
          const x=k%w;
          const z=Math.floor(k/w);

          const grid=cuts.map(b=>cuts.map(a=>{
            const i=x+(a===0?-1:a===n?1:0);
            const j=z+(b===0?-1:b===n?1:0);

            const high=
              pier(i,z) ||
              pier(x,j) ||
              pier(i,j);

            return [
              x*n+a,
              high?deckY:waterY,
              z*n+b
            ];
          }));

          for (let j=0;j<3;j++) {
            for (let i=0;i<3;i++) {
              const a=grid[j][i];
              const b=grid[j+1][i];
              const d=grid[j+1][i+1];
              const e=grid[j][i+1];

              if (Math.max(
                a[1],b[1],d[1],e[1]
              )===waterY) continue;

              const color=(x+z)%2
                ? 0x918471
                : 0x9b8d77;

              const alt=
                (i===0 && j===2) ||
                (i===2 && j===0);

              const [u,v,r,s]=alt
                ? [b,d,e,a]
                : [a,b,d,e];

              if (Math.max(u[1],v[1],r[1])>waterY)
                tri(u,v,r,color);

              if (Math.max(u[1],r[1],s[1])>waterY)
                tri(u,r,s,color);
            }
          }

          // Shoreline riprap remains outside walkable tiles.

          for (const [u,v] of [
            [1,0],[-1,0],[0,1],[0,-1]
          ]) {
            if (!pier(x+u,z+v)) continue;

            for (let i=0;i<3;i++) {
              const a=(i-1)*7;
              const r=2+(k+i*5)%3;

              box(
                (x+.5)*n+u*(n/2-10)+v*a,
                waterY-1,
                (z+.5)*n+v*(n/2-10)+u*a,
                r*1.5,
                1+(deckY-waterY)*.24+r*.6,
                r+1,
                i===1?0x544f51:0x716968
              );
            }
          }
        }
      });
    }

    // ------------------------------------------------------------
    // Water-only route discovery
    // ------------------------------------------------------------

    function strips(width,minTiles) {
      const out=[];

      for (const swap of [false,true]) {
        const A=swap?h:w;
        const B=swap?w:h;
        const run=new Int32Array(A);

        for (let j=0;j<B;j++) {
          let a=0;

          for (let i=0;i<=A;i++) {
            if (i<A) {
              run[i]=(swap?wet(j,i):wet(i,j))
                ? run[i]+1
                : 0;
            }

            if (i<A && run[i]>=width)
              continue;

            if (i-a>=minTiles) {
              const b=j+1-width;

              const along=swap?dock.y:dock.x;
              const across=swap?dock.x:dock.y;

              const start=Math.max(
                a,
                Math.min(
                  i-minTiles,
                  Math.floor(along/n)-(width===2?11:2)
                )
              );

              const end=Math.min(i,start+22);

              const x=(swap?b:start)*n;
              const z=(swap?start:b)*n;
              const X=(swap?b+width:end)*n;
              const Z=(swap?end:b+width)*n;

              out.push({
                x,z,X,Z,swap,

                len:(end-start)*n,

                cost:
                  Math.hypot(
                    start*n-along,
                    (b+width/2)*n-across
                  )+
                  (width>2 && (b<2 || run[a]<width+2)
                    ? 80
                    : 0)
              });
            }

            a=i+1;
          }
        }
      }

      return out.sort((a,b)=>a.cost-b.cost);
    }

    function free(b) {
      return reserved.every(a=>
        b.X<=a.x ||
        b.x>=a.X ||
        b.Z<=a.z ||
        b.z>=a.Z
      );
    }

    const wide=strips(6,14)[0];
    const course=wide || strips(4,11)[0];
    const scale=wide?1:.63;

    if (course) reserved.push(course);

    function point(b,u,v,a) {
      return b.swap
        ? {x:b.x+v,z:b.z+u,a:pi/2-a}
        : {x:b.x+u,z:b.z+v,a};
    }

    // ------------------------------------------------------------
    // Vessel models
    // ------------------------------------------------------------

    function hull(kind) {
      const [L,B,H,col]={
        tug:[44,19,5,rust],
        barge:[112,36,6,green],
        queen:[128,38,7,cream],
        skiff:[30,11,3,blue],
        runner:[33,12,4,red]
      }[kind];

      const l=L/2;
      const b=B/2;

      const rim=[
        [-l,-b],
        [.57*l,-b],
        [l,-.42*b],
        [l,.42*b],
        [.57*l,b],
        [-l,b]
      ];

      rim.forEach(([x,z],i)=>{
        const [u,v]=rim[(i+1)%rim.length];

        quad(
          [x,-2,z],
          [x,H,z],
          [u,H,v],
          [u,-2,v],
          col
        );

        tri(
          [0,H,0],
          [u,H,v],
          [x,H,z],
          kind==='queen'?rust:ink
        );
      });

      const add=(x,y,l,h,w,c,z=0)=>
        box(x,H+y,z,l,h,w,c);

      function cabin(x,y,l,h,w) {
        add(x,y,l,h,w,cream);
        add(x,y+h*.4,l+.3,h*.45,w+.3,glass);
        add(x,y+h,l+3,1.4,w+3,ink);

        for(let i=-1;i<=1;i++)
          add(x+i*l*.31,y,.9,h,w+.6,cream);
      }

      if (kind==='tug') {
        cabin(3,0,20,8,13);
        cabin(6,9,12,7,11);

        add(-11,0,5,18,5,ink);
        add(-11,12,5.5,3,5.5,gold);

        add(6,17,1,6,1,cream);
        add(6,22,2,2,2,red);

        for(const z of [-10,10]) {
          for(const x of [-15,-4,8])
            add(x,-4,4,7,2,ink,z);
        }

      } else if (kind==='barge') {
        for(let i=-1;i<=1;i++) {
          for(const j of [-1,1]) {
            add(
              i*32,
              0,
              30,
              9+(i===j?5:0),
              14,
              [rust,gold,blue][(i+j+3)%3],
              j*8
            );
          }
        }

      } else if (kind==='queen') {
        cabin(0,0,93,11,30);
        cabin(0,12,84,10,27);
        cabin(24,23,20,9,19);

        for (const s of [-1,1]) {
          add(14,23,5,28,5,ink,s*10);
          add(14,46,7,4,7,gold,s*10);

          for(let i=-4;i<=4;i++)
            add(i*10,0,1.3,23,1.3,cream,s*17);

          for(const y of [4,16])
            add(0,y,99,1,1,rust,s*17);
        }

        for (const z of [-16,16])
          add(-63,-1,18,3,2,ink,z);

      } else {
        add(-12,-1,4,6,5,ink);
        add(2,0,2,5,10,cream);
        add(2,2,2.3,3,9,glass);
        add(-5,0,3,2,9,gold);

        if (kind==='runner') {
          add(-8,0,1,16,1,ink);
          add(-12,11,9,5,1.5,red);
          add(8,0,8,5,8,gold);
        }
      }
    }

    function ship(kind) {
      return mesh(kind,()=>hull(kind));
    }

    // ------------------------------------------------------------
    // Moving traffic
    // ------------------------------------------------------------

    const convoy=[];

    if (course) {
      for (const kind of [
        'tug','skiff','queen','skiff','barge'
      ]) {
        const obj=ship(kind);

        obj.scale.setScalar(scale);

        convoy.push(obj);
        fleet.push({obj});
      }
    }

    // ------------------------------------------------------------
    // Moored vessels
    // ------------------------------------------------------------

    const moor=strips(2,5);

    for (const kind of [
      'tug','skiff','barge','skiff','tug','skiff'
    ]) {
      const L=kind==='barge'?5:3;
      let found=false;

      for (const row of moor) {
        for(let a=0;a+L*n<=row.len;a+=n) {
          const mid=point(row,a+L*n/2,n,0);

          const edge=[-1,1].find(s=>{
            const q=point(
              row,
              a+L*n/2,
              n+s*1.5*n,
              0
            );

            return pier(
              Math.floor(q.x/n),
              Math.floor(q.z/n)
            );
          });

          if (!edge) continue;

          const lo=point(row,a,0,0);
          const hi=point(row,a+L*n,2*n,0);

          const b={
            x:lo.x,
            z:lo.z,
            X:hi.x,
            Z:hi.z
          };

          if (!free(b)) continue;

          reserved.push(b);
          fleet.push({obj:ship(kind),mid});

          found=true;
          break;
        }

        if (found) break;
      }
    }

    // ------------------------------------------------------------
    // Mission objects pooled across retries
    // ------------------------------------------------------------

    const runner=ship('runner');
    runner.scale.setScalar(scale);

    const bag=mesh('yellow',()=>{
      box(0,-1,0,10,9,10,gold);
      box(0,0,0,11,2,11,cream);
      box(0,8,0,1,14,1,ink);
      box(0,19,0,1.3,5,9,gold);
    });

    // ------------------------------------------------------------
    // Animated stern wheel
    // ------------------------------------------------------------

    const wheel=mesh('wheel',()=>{
      for (let i=0;i<8;i++) {
        const a=i*pi/4;
        const x=Math.cos(a);
        const y=Math.sin(a);

        const v=(r,u,z)=>[
          r*x-u*y,
          r*y+u*x,
          z
        ];

        quad(
          v(9,-2,-14),
          v(9,2,-14),
          v(9,2,14),
          v(9,-2,14),
          red
        );

        for (const z of [-14,14]) {
          quad(
            v(0,-1,z),
            v(9,-1,z),
            v(9,1,z),
            v(0,1,z),
            rust
          );
        }
      }

      box(0,-2,0,4,4,34,ink);
    });

    if (course) {
      convoy[2].add(wheel);
      wheel.position.set(-69,7,0);
    } else {
      wheel.visible=false;
    }

    // ------------------------------------------------------------
    // Shared dynamic wake geometry
    // ------------------------------------------------------------

    const wake=mesh('wake',()=>{
      for (let i=0;i<12;i++) {
        quad(
          [0,0,0],
          [0,0,1],
          [1,0,1],
          [1,0,0],
          0xa7d8c7
        );
      }
    });

    wake.frustumCulled=false;

    const pos=wake.geometry.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);

    const stern={
      tug:22,
      queen:76,
      barge:56,
      skiff:15,
      runner:17
    };

    let count=0;

    function foam(q,obj,speed) {
      const u=Math.cos(q.a);
      const v=Math.sin(q.a);

      const back=stern[obj.name];

      const beam=back>40
        ? 16
        : obj===convoy[0]?8:5;

      const len=
        12+
        Math.min(24,speed*.42)+
        2*Math.sin(clock*6+back);

      function put(d,b) {
        pos.setXYZ(
          count++,
          q.x-scale*(u*d+v*b),
          waterY+.24,
          q.z+scale*(u*b-v*d)
        );
      }

      for (const side of [-1,1]) {
        const a=side*beam;
        const b=side*(beam+len*.39);
        const e=back+len;

        put(back,a);
        put(back,a+side*3);
        put(e,b+side);

        put(back,a);
        put(e,b+side);
        put(e,b);
      }
    }

    // ------------------------------------------------------------
    // Continuous river course
    // ------------------------------------------------------------

    const radius=32*scale;
    const inset=96*scale;

    const straight=course
      ? course.len-2*inset
      : 0;

    const lap=2*(straight+pi*radius);

    function track(d,shift=0) {
      d=((d%lap)+lap)%lap;

      const back=d>=lap/2;

      if (back) d-=lap/2;

      const a=Math.max(0,(d-straight)/radius);

      const u=
        Math.min(straight,d)+
        radius*Math.sin(a);

      const v=radius*Math.cos(a);

      const q=point(
        course,
        back?course.len-inset-u:inset+u,
        (wide?3:2)*n+(back?v:-v),
        a+(back?pi:0)
      );

      q.x-=Math.sin(q.a)*shift*scale;
      q.z+=Math.cos(q.a)*shift*scale;

      return q;
    }

    function put(obj,q,bob) {
      obj.position.set(
        q.x,
        waterY+bob,
        q.z
      );

      obj.rotation.y=-q.a;
    }

    const slots=[0,.28,.46,.65,.84];

    let clock=0;
    let phase=0;
    let focus=null;
    let owner=null;
    let active=null;
    let dead=false;

    // ------------------------------------------------------------
    // Cleanup
    // ------------------------------------------------------------

    function release(m) {
      if (m && owner!==m) return;

      focus=null;
      owner=null;
      active=null;

      runner.visible=false;
      bag.visible=false;

      wake.geometry.setDrawRange(0,0);
    }

    // ------------------------------------------------------------
    // Original 12-second chase physics
    //
    // r.t is cumulative across all three wait steps.
    // The mission runner may reset m.st.t at 4s and 8s.
    // Nothing here depends on m.st.t or the current step index.
    // ------------------------------------------------------------

    function chase(r,dt,steer) {
      let left=Math.min(dt,END-r.t);

      while (
        left>1e-9 &&
        r.t<END &&
        (r.tag || r.t<LIMIT)
      ) {
        const next=r.tag
          ? (r.t<BAG?BAG:END)
          : LIMIT;

        const h=Math.min(
          left,
          1/60,
          next-r.t
        );

        left-=h;

        r.t=next-r.t-h<1e-9
          ? next
          : r.t+h;

        r.shift+=
          (steer*20-r.shift)*
          (1-Math.exp(-7*h));

        if (!r.tag) {
          r.lane=
            15*Math.sin(
              Math.min(9,r.t)*pi/3
            );

          const error=Math.abs(r.shift-r.lane);
          const old=r.gap;

          r.gap=Math.max(
            32,
            old-h*(15-.35*error)
          );

          r.speed=58+(old-r.gap)/h;

          phase+=(58*h+old-r.gap)*scale;

          const tug=track(
            phase,
            r.shift
          );

          const sk=track(
            phase+r.gap*scale,
            r.lane
          );

          const distance=Math.hypot(
            tug.x-sk.x,
            tug.z-sk.z
          );

          if (
            r.gap<=38 &&
            error<=11 &&
            distance<=44*scale
          ) {
            r.tag=true;

            r.bagAt=
              phase+
              (BAG-r.t)*64*scale;

            G.toast(
              'Tagged! Hold right for the yellow bag.',
              1.7
            );
          }

        } else {
          r.speed=64;

          phase+=64*h*scale;

          if (r.t>=BAG && !r.checked) {
            r.checked=true;
            r.bonus=r.shift>9;

            if (r.bonus)
              G.toast('Yellow bag aboard',1);
          }
        }
      }

      if (!r.tag && Math.ceil(LIMIT-r.t)!==r.last) {
        r.last=Math.ceil(LIMIT-r.t);

        if (r.last>0) {
          G.toast(
            'SKIFF  '+
            r.last+
            's  ·  '+
            Math.ceil(r.gap/44)+
            ' tug lengths',
            .9
          );
        }
      }
    }

    // ------------------------------------------------------------
    // Simulation
    // ------------------------------------------------------------

    function tick(dt,steer=0) {
      if (dead) return null;

      dt=Number.isFinite(dt)
        ? Math.max(0,dt)
        : 0;

      // keyboard and on-foot joystick players steer with the move axis (render3d only passes the in-car touch ring)
      if (!steer && G.input) steer=G.input.mx||0;

      steer=Math.max(
        -1,
        Math.min(1,steer||0)
      );

      const m=G.M && G.M.cur;
      let r=m && m.mailRide;

      if (active && (m!==owner || active!==r))
        release();

      if (r && !course) {
        r.finish(m);
        r=null;
      }

      clock+=dt;
      count=0;

      if (r) {
        if (r!==active) {
          owner=m;
          active=r;

          r.lane=0;
          r.speed=58;
        }

        chase(r,dt,steer);

        if (!r.tag && r.t>=LIMIT) {
          r.finish(m);
          r=null;
        }

      } else {
        phase+=26*dt;
      }

      phase%=lap;

      runner.visible=!!r && !r.tag;
      bag.visible=!!r && r.tag && !r.checked;

      if (runner.visible) {
        const q=track(
          phase+r.gap*scale,
          r.lane
        );

        put(
          runner,
          q,
          .25*Math.sin(6*clock)
        );

        foam(q,runner,58);
      }

      if (bag.visible) {
        put(
          bag,
          track(r.bagAt,20),
          .24*Math.sin(4*clock)
        );
      }

      const speed=r?r.speed:26/scale;

      // Bounded independent speed changes prevent overtaking.

      convoy.forEach((obj,i)=>{
        const f=.31+.04*i;
        const a=clock*f+i;

        const d=
          phase+
          slots[i]*lap+
          (i?9*scale*Math.sin(a):0);

        const v=
          speed+
          (i?9*f*Math.cos(a):0);

        const q=track(
          d,
          !i && r?r.shift:0
        );

        put(
          obj,
          q,
          .28*Math.sin(clock*(1.8+i*.09)+i)
        );

        foam(q,obj,v);

        if (i===2) {
          wheel.rotation.z=
            (wheel.rotation.z-v*dt/9)%(2*pi);
        }

        if (r && !i) {
          focus={
            x:q.x,
            y:q.z,
            a:q.a
          };
        }
      });

      wake.geometry.setDrawRange(0,count);
      pos.needsUpdate=true;

      const player=G.player.car || G.player;

      fleet.forEach(({obj,mid},i)=>{
        if (!mid) return;

        const a=clock*(.52+i*.027)+i;
        const drift=1.1*Math.sin(a);

        const x=mid.x+drift*Math.cos(mid.a);
        const z=mid.z+drift*Math.sin(mid.a);

        const alpha=clamp(
          (Math.hypot(
            player.x-x,
            player.y-z
          )-16)/30
        );

        obj.visible=alpha>0;

        const mat=obj.material;

        if (mat.transparent!==(alpha<1)) {
          mat.transparent=alpha<1;
          mat.depthWrite=alpha===1;
          mat.needsUpdate=true;
        }

        mat.opacity=alpha;

        put(
          obj,
          {x,z,a:mid.a},
          .28*Math.sin(a*2.5)
        );
      });

      return focus;
    }

    // ------------------------------------------------------------
    // Camera override
    // ------------------------------------------------------------

    function camera(cam) {
      if (
        !focus ||
        G.M.cur!==owner ||
        owner.mailRide!==active
      ) return;

      const {x,y,a}=focus;

      const u=Math.cos(a);
      const v=Math.sin(a);

      cam.position.set(
        x-78*u,
        waterY+58,
        y-78*v
      );

      cam.lookAt(
        x+32*u,
        waterY+4,
        y+32*v
      );
    }

    // ------------------------------------------------------------
    // World teardown
    // ------------------------------------------------------------

    function dispose() {
      if (dead) return;

      dead=true;

      release();

      if (views.get(G)===api)
        views.delete(G);

      scene.remove(group);

      geometry.forEach(g=>g.dispose());
      materials.forEach(m=>m.dispose());
    }

    const api={
      tick,
      camera,
      release,
      dispose,
      group,
      course,
      fleet
    };

    views.set(G,api);

    scene.add(group);
    tick(0);

    return api;
  }

  root.River84={mission,create};

})(typeof window==='undefined'?globalThis:window);