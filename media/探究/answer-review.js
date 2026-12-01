/* Grouped, evidence-led answer review. Records remain in the original course state. */
(() => {
'use strict';
const C=window.COURSE_CONTENT;if(!C?.answerKey)return;
const light=!!document.querySelector('#light-answer-key');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const WATER_BRANCHES=[{"id":"C0","delta":0,"kind":"腹線","points":[[0.0,2.6457513110645907],[0.0,6.324555320336759],[0.0,9.539392014169456]],"labels":["","",""]},{"id":"L1","delta":-1,"kind":"節線","points":[[-0.9166666666666666,4.545296714431547],[-1.25,6.777720855862979],[-1.5833333333333333,8.887803753208976]],"labels":["","",""]},{"id":"R1","delta":1,"kind":"節線","points":[[0.9166666666666666,4.545296714431547],[1.25,6.777720855862979],[1.5833333333333333,8.887803753208976]],"labels":["B1","B2","B3"]},{"id":"L2","delta":-2,"kind":"腹線","points":[[-1.6666666666666667,3.771236166328253],[-2.3333333333333335,5.962847939999438],[-3.0,8.0]],"labels":["","",""]},{"id":"R2","delta":2,"kind":"腹線","points":[[1.6666666666666667,3.771236166328253],[2.3333333333333335,5.962847939999438],[3.0,8.0]],"labels":["A1","A2","A3"]},{"id":"L3","delta":-3,"kind":"節線","points":[[-2.25,2.9047375096555625],[-3.25,4.993746088859544],[-4.25,6.887488656977955]],"labels":["","",""]},{"id":"R3","delta":3,"kind":"節線","points":[[2.25,2.9047375096555625],[3.25,4.993746088859544],[4.25,6.887488656977955]],"labels":["","",""]},{"id":"L4","delta":-4,"kind":"腹線","points":[[-3.3333333333333335,2.981423969999718],[-4.666666666666667,4.714045207910316],[-6.0,6.324555320336759]],"labels":["","",""]},{"id":"R4","delta":4,"kind":"腹線","points":[[3.3333333333333335,2.981423969999718],[4.666666666666667,4.714045207910316],[6.0,6.324555320336759]],"labels":["","",""]},{"id":"L5","delta":-5,"kind":"節線","points":[[-3.75,1.8540496217739157],[-5.416666666666667,3.1874319164842095],[-7.083333333333333,4.396178896369996]],"labels":["","",""]},{"id":"R5","delta":5,"kind":"節線","points":[[3.75,1.8540496217739157],[5.416666666666667,3.1874319164842095],[7.083333333333333,4.396178896369996]],"labels":["","",""]}];
const terms=['完全建設性干涉','完全破壞性干涉','建設性干涉','破壞性干涉','中央亮紋','相鄰暗紋','疊加原理','合成電場','合成位移','合成振幅','完整週期','波程差','相干波源','次波源','波動性','平衡位置','直線傳播','光強','振幅','位移','波面','波峰','波谷','光路','腹線','節線'];
const bold=s=>e(s).replace(new RegExp(terms.join('|'),'g'),s=>'<strong>'+s+'</strong>');
const EXPECT=light?C.inferenceExpected:{W_Q2_A_SUM:'＋1.8',W_Q2_B_SUM:'0',W_Q2_A_AFTER:'各沿原方向繼續前進',W_Q2_B_AFTER:'各沿原方向繼續前進',W_Q5A_CONSTRUCTIVE:'A1',W_Q5A_DESTRUCTIVE:'B1',W_Q5A_COMPARE:'A1振幅為2；B1整個週期的合成位移皆為0',W_Q6_ALT:'節線6條，腹線5條',W_Q6_RULE:'左右對稱，腹線與節線交錯排列，彼此不相交'};
const key=q=>C.answerKey[q]?.answer||'請對照圖像與說明。';
const svg=(w,h,body,label)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${e(label)}" class="review-svg">${body}</svg>`;
const line=(a,b,color,extra='')=>`<path d="M${a.join(',')} L${b.join(',')}" fill="none" stroke="${color}" stroke-width="3" ${extra}/>`;
const txt=(x,y,t,extra='')=>`<text x="${x}" y="${y}" fill="#244a42" font-family="system-ui,sans-serif" font-size="17" ${extra}>${e(t)}</text>`;
function pulse(opposite=false){
 const path=(cx,amp,base)=>'M'+Array.from({length:181},(_,i)=>{const x=30+i*3.2;return x.toFixed(1)+','+(base-amp*Math.exp(-(((x-cx)/37)**2))).toFixed(1)}).join(' L');
 return svg(640,280,txt(20,25,'完全重疊：'+(opposite?'＋1＋(−1)＝0':'＋1＋0.8＝＋1.8'))+line([30,120],[610,120],'#b6ccc2')+`<path d="${path(320,opposite?0:72,120)}" stroke="#2b74a5" stroke-width="4" fill="none"/>`+txt(20,160,'通過後：各沿原方向傳播')+line([30,245],[610,245],'#b6ccc2')+`<path d="${path(200,opposite?-40:32,245)}" stroke="#d94a4a" stroke-width="3" fill="none"/><path d="${path(440,40,245)}" stroke="#287e69" stroke-width="3" fill="none"/>`+txt(160,198,'← 原向左')+txt(408,198,'原向右 →'), '繩波完全重疊及通過後的參考波形');
}
function period(opposite=false,name='A1',electric=false){
 const y0=130,amp=42,x0=48,w=490;
 let body=txt(48,24,name+(opposite?'：兩列波等大反向':'：兩列波振動情形相同'));
 for(let i=-2;i<=2;i++){const y=y0-i*amp;body+=line([x0,y],[x0+w,y],'#d8e4de','stroke-width="1"')+txt(16,y+5,String(i),'font-size="13"');}
 const curve=(a)=>'M'+Array.from({length:201},(_,i)=>{const t=i/200;return (x0+t*w).toFixed(1)+','+(y0-a*amp*Math.sin(2*Math.PI*t)).toFixed(1)}).join(' L');
 body+=`<path d="${curve(1)}" stroke="#2b74a5" stroke-width="3" fill="none"/><path d="${curve(opposite?-1:1)}" stroke="#bd5735" stroke-width="3" stroke-dasharray="6 5" fill="none"/><path d="${curve(opposite?0:2)}" stroke="#183c37" stroke-width="3" stroke-dasharray="3 4" fill="none"/>`;
 ['0','T/4','T/2','3T/4','T'].forEach((s,i)=>body+=txt(x0+i*w/4,236,s,'font-size="14" text-anchor="middle"'));
 body+=txt(290,263,electric?'時間（縱軸：相對電場）':'時間（縱軸：相對位移）','font-size="13" text-anchor="middle"');
 return svg(580,280,body,name+'完整週期的分波與合成曲線');
}
function waterLines(){
 const xy=(x,y)=>[50+(x+8)/16*560,30+(10-y)/9*290];let body='';
 for(let x=-8;x<=8;x+=2)body+=line(xy(x,1),xy(x,10),'#dce6e0','stroke-width="1"');
 for(let y=2;y<=10;y+=2)body+=line(xy(-8,y),xy(8,y),'#dce6e0','stroke-width="1"');
 body+='<rect x="50" y="30" width="560" height="290" stroke="#809b90" fill="none"/>';
 for(let d=-5;d<=5;d++){
  const a=Math.abs(d)/2;const pts=[];
  for(let y=1;y<=10.001;y+=.05){const x=d===0?0:Math.sign(d)*a*Math.sqrt(1+y*y/(9-a*a));if(Math.abs(x)>8)break;pts.push(xy(x,y).map(v=>v.toFixed(1)).join(','));}
  body+=`<path d="M${pts.join(' L')}" fill="none" stroke="${d%2?'#bd5735':'#2b74a5'}" stroke-width="3"/>`;
 }
 for(const branch of WATER_BRANCHES)for(const [x,y]of branch.points){const p=xy(x,y);body+=branch.kind==='腹線'?`<circle cx="${p[0]}" cy="${p[1]}" r="4" stroke="#2b74a5" fill="white" stroke-width="2"/>`:line([p[0]-3,p[1]-3],[p[0]+3,p[1]+3],'#bd5735')+line([p[0]-3,p[1]+3],[p[0]+3,p[1]-3],'#bd5735');}
 body+='<rect x="50" y="322" width="560" height="32" fill="#edf0ee"/>'+txt(330,344,'灰區：波源連線參考位置，不列入線數','text-anchor="middle" font-size="14"')+txt(55,380,'藍色：5條腹線　棕色：6條節線');
 return svg(660,400,body,'水波作圖參考：五條腹線與六條節線');
}
function lightPaths(){
 const sx=125,sy=[100,240],screen=565,cy=170,lambda=50;
 let low=cy,hi=500;for(let i=0;i<70;i++){let y=(low+hi)/2;const d=Math.hypot(screen-sx,y-sy[0])-Math.hypot(screen-sx,y-sy[1]);if(d<lambda/2)low=y;else hi=y;}const dy=(low+hi)/2;
 let body=`<rect x="560" y="30" width="16" height="285" fill="#173a34"/>`;
 for(const yy of sy){body+=`<rect x="109" y="${yy-25}" width="17" height="50" fill="#e0ede6"/>`+`<circle cx="${sx}" cy="${yy}" r="5" fill="#e98a3c"/>`;body+=line([sx,yy],[screen,cy],'#2b74a5')+line([sx,yy],[screen,dy],'#bd5735');}
 body+=txt(70,104,'S₁')+txt(70,244,'S₂')+txt(580,cy+5,'中央亮紋')+txt(580,dy+5,'相鄰暗紋')+txt(125,350,'藍色：兩條等長光路　棕色：兩條光路有半個波長的波程差','font-size="15"');
 return svg(700,375,body,'兩狹縫分別到中央亮紋及相鄰暗紋的四條光路');
}
function fringes(){let body='<rect x="10" y="10" width="620" height="220" fill="#120904"/>';for(let x=20;x<625;x+=2){const a=Math.cos(Math.PI*(x-320)/48)**2*Math.exp(-(((x-320)/330)**2));body+=`<rect x="${x}" y="25" width="2" height="185" fill="rgb(${Math.round(245*a)},${Math.round(65*a)},${Math.round(35*a)})"/>`;}
 return svg(640,255,body+txt(320,250,'理想模型：中央亮紋，兩側明暗相間','font-size="15" text-anchor="middle"'),'屏幕亮暗條紋的正面示意');}
const legend='<p class="review-legend">藍實線：波1　棕虛線：波2　深色短虛線：合成</p>';
const rows=(...r)=>r;
const GROUPS=light?[
 {
  "id": "prediction",
  "title": "Q1｜回看屏幕圖樣的預測",
  "take": "保留預測與理由，再與實拍比較。起初預測不同不影響觀察。",
  "target": "#prediction-pad",
  "draw": [
   "L2_Q01_PATTERN_DRAW",
   "L2_Q01_PATTERN_DRAW_ALT"
  ],
  "rows": [
   [
    "L2_Q01_PATTERN_CHOICE",
    "原先預測"
   ],
   [
    "L2_Q01_REASON",
    "預測理由"
   ]
  ],
  "why": [
   "同一束單色光通過雙狹縫，屏幕可見多條明暗相間的干涉條紋。",
   "先前的預測可保留，用觀察指出需要修正的想法。"
  ],
  "open": true
 },
 {
  "id": "screen",
  "title": "Q2｜實拍觀察與模型比較",
  "take": "照片記錄實際現象；模型用來解釋，兩者尺度不能直接混用。",
  "target": "#l-q2",
  "photo": "../../media/第2節/真實實驗照片/雙狹縫干涉_紅光實拍_裁切_Patrick_Edwin_Moran_CC-BY-SA-3.0.jpg",
  "credit": "Patrick Edwin Moran，CC BY-SA 3.0；定性比較。",
  "draw": [
   "L2_Q02_OBSERVATION_DRAW",
   "L2_Q02_OBSERVATION_DRAW_ALT"
  ],
  "rows": [
   [
    "L2_Q02_SOURCE",
    "觀察資料來源"
   ],
   [
    "L2_Q02_FEATURES",
    "兩項特徵"
   ],
   [
    "L_Q2_PHOTO_NAME",
    "照片來源／名稱"
   ],
   [
    "L_Q2_COMPARE",
    "與模擬比較"
   ]
  ],
  "why": [
   "可記錄中央亮紋、明暗相間及兩側近似對稱等兩項可見特徵。",
   "照片可能呈現繞射包絡及器材差異；圓弧是波面，不是屏幕條紋。"
  ],
  "open": true
 },
 {
  "id": "initial",
  "title": "Q3｜保留初步解釋",
  "take": "先用水波干涉經驗提出可能原因，再依課堂證據補充。",
  "target": "#l-q3",
  "rows": [
   [
    "L_Q3_INITIAL",
    "原先解釋"
   ],
   [
    "L_Q3_SUPPLEMENT",
    "觀察Q4後補充"
   ]
  ],
  "why": [
   "可提出兩列光波疊加的初步解釋，之後用Q4至Q6檢查。",
   "開放式解釋由教師依理由與證據判讀，不由字詞是否相同評分。"
  ],
  "open": true
 },
 {
  "id": "comparison",
  "title": "Q4｜一維波疊加與光的實際亮暗",
  "take": "同相相互增強；等振幅反相完全相消。",
  "target": "#light-wave-comparison",
  "graphic": "<img src=\"../../media/探究/light-wave-comparison.png\" alt=\"一維波與光的實際現象對照\" style=\"width:100%\">",
  "rows": [
   [
    "L_Q4_RECALL_SAME",
    "A：一維波合成振幅"
   ],
   [
    "L_Q5_P_CHECK",
    "A：光的現象與說明"
   ],
   [
    "L_Q4_RECALL_OPPOSITE",
    "B：一維波合成振幅"
   ],
   [
    "L_Q5_Q_CHECK",
    "B：光的現象與說明"
   ]
  ],
  "why": [
   "每列相對振幅1：同相時合成振幅2，對應光的建設性干涉與亮紋。",
   "等振幅反相時合成振幅0，對應光的完全破壞性干涉與理想暗紋。",
   "一維波比較位移，光波疊加的是電場；光強與合成電場振幅的平方成正比，不能只由單一瞬間電場為0判暗紋。"
  ]
 },
 {
  "id": "plan",
  "title": "Q5a｜自己的比較計畫",
  "take": "先決定比較位置、記錄資料及理由。",
  "target": "#l-q5",
  "rows": [
   [
    "L_Q4_PLAN",
    "比較的位置或條件"
   ],
   [
    "L_Q5_PLAN_DATA",
    "資料與理由"
   ]
  ],
  "why": [
   "可固定裝置，比較波程差0、半個、一個及一個半波長。",
   "記錄點選前預測、兩路長度、干涉類型及實際亮暗，將推測與證據分開。"
  ],
  "open": true
 },
 {
  "id": "wavepath",
  "title": "Q5b–c｜兩路、干涉類型與亮暗",
  "take": "起始同相且同介質時，整數倍波長為同相增強；半波長奇數倍為反相。",
  "target": "#double-slit-sim",
  "rows": [
   [
    "L_Q5_PRED_0",
    "0：原先預測"
   ],
   [
    "L_Q5_R1_0",
    "0：第一路（波長）"
   ],
   [
    "L_Q5_R2_0",
    "0：第二路（波長）"
   ],
   [
    "L_Q5_TYPE_0",
    "0：干涉類型"
   ],
   [
    "L_Q5_DELTA_0",
    "0：實際亮暗"
   ],
   [
    "L_Q5_PRED_1",
    "半個波長：原先預測"
   ],
   [
    "L_Q5_R1_1",
    "半個波長：第一路（波長）"
   ],
   [
    "L_Q5_R2_1",
    "半個波長：第二路（波長）"
   ],
   [
    "L_Q5_TYPE_1",
    "半個波長：干涉類型"
   ],
   [
    "L_Q5_DELTA_1",
    "半個波長：實際亮暗"
   ],
   [
    "L_Q5_PRED_2",
    "一個波長：原先預測"
   ],
   [
    "L_Q5_R1_2",
    "一個波長：第一路（波長）"
   ],
   [
    "L_Q5_R2_2",
    "一個波長：第二路（波長）"
   ],
   [
    "L_Q5_TYPE_2",
    "一個波長：干涉類型"
   ],
   [
    "L_Q5_DELTA_2",
    "一個波長：實際亮暗"
   ],
   [
    "L_Q5_PRED_3",
    "一個半波長：原先預測"
   ],
   [
    "L_Q5_R1_3",
    "一個半波長：第一路（波長）"
   ],
   [
    "L_Q5_R2_3",
    "一個半波長：第二路（波長）"
   ],
   [
    "L_Q5_TYPE_3",
    "一個半波長：干涉類型"
   ],
   [
    "L_Q5_DELTA_3",
    "一個半波長：實際亮暗"
   ]
  ],
  "why": [
   "波程差是兩路長度之差的絕對值；讀值由固定模型取得，預測不同可以保留。",
   "0及一個波長：建設性干涉，形成亮紋。半個及一個半波長：破壞性干涉；觀察處等振幅時完全相消，形成理想暗紋。",
   "兩路不等長仍可能同相；相差一整個波長時再次增強。"
  ]
 },
 {
  "id": "paths",
  "title": "Q5d｜四條光路與時間比較",
  "take": "亮紋與暗紋都有兩列光波到達；圓弧表示波面。",
  "target": "#draw-light-paths",
  "draw": [
   "L_Q4_PATH_DRAW"
  ],
  "rows": [
   [
    "L_Q4_B_PATH",
    "B亮紋：兩波能否到達"
   ],
   [
    "L_Q4_D_PATH",
    "D暗紋：兩波能否到達"
   ],
   [
    "L_Q4_B_TIME",
    "B亮紋：經過一段時間"
   ],
   [
    "L_Q4_D_TIME",
    "D暗紋：經過一段時間"
   ]
  ],
  "why": [
   "從S₁、S₂各畫直線到B與D，共四條光路。",
   "波面持續傳播；固定相干光源及裝置時，亮暗條紋位置保持不變。暗紋不能解釋成兩路都沒有光波到達。"
  ]
 },
 {
  "id": "whole",
  "title": "Q6｜中央、交替與對稱",
  "take": "以中央亮紋B為中心，比較P、P′的兩路。",
  "target": "#huygens-canvas",
  "rows": [
   [
    "L_Q6_CENTER_MODEL",
    "中央亮紋B"
   ],
   [
    "L_Q6_ALTERNATE_MODEL",
    "明暗相間"
   ],
   [
    "L_Q6_SYMMETRY_MODEL",
    "對稱P、P′"
   ]
  ],
  "why": [
   "B到兩狹縫等距，波程差為0，兩列光波同相增強。",
   "向外移動時波程差改變，依序發生增強或相消，形成明暗相間。",
   "P、P′的兩路長短互換，波程差大小相同，因此亮暗相同。"
  ]
 },
 {
  "id": "conclusion",
  "title": "Q7｜個人結論",
  "take": "自己的結論先保留，再查核其中一句。",
  "target": "#l-q7",
  "rows": [
   [
    "L_Q7_OWN",
    "我的結論"
   ]
  ],
  "why": [
   "參考：同一束單色光照亮兩狹縫，可將兩狹縫視為同相次波源；起始同相且同介質時，波程差為整數倍波長產生建設性干涉，半波長奇數倍產生破壞性干涉，等振幅時完全相消。",
   "中央等距形成亮紋，向外波程差改變而明暗交替；對稱位置的波程差大小相同，所以亮暗相同。開放式表達由教師依證據與條件判讀。"
  ],
  "open": true
 },
 {
  "id": "reflection",
  "title": "Q8｜查核與反思紀錄",
  "take": "節錄說法與課堂資料逐項核對；AI回覆不是新實驗資料。",
  "target": "#l-q8",
  "rows": [
   [
    "L_AI_PLAN",
    "查核計畫"
   ],
   [
    "L_AI_QUOTE",
    "說法節錄"
   ],
   [
    "L_AI_EVIDENCE",
    "課堂資料"
   ],
   [
    "L_AI_JUDGE",
    "我的判定"
   ],
   [
    "L_AI_REASON",
    "理由／條件"
   ],
   [
    "L_AI_REFLECT",
    "幫助或干擾"
   ],
   [
    "L_AI_MODE",
    "使用方式"
   ],
   [
    "L_AI_PURPOSE",
    "用途"
   ]
  ],
  "why": [
   "指出Q4至Q6的題號、位置、圖像特徵或數值關係，再判定支持、不支持或資料不足。",
   "只查核一項說法，保留Q7的獨立結論並說明理由；使用方式與用途如實記錄，開放式判斷由教師評閱。"
  ],
  "open": true
 }
]:[
 {id:'rope-a',title:'Q1｜案例A：兩個向上脈衝相遇',take:'重疊時位移相加，通過後各沿原方向傳播。',target:'#draw-rope-q1',graphic:pulse(),draw:['L1_Q01_ROPE_DRAW','L1_Q01_ROPE_DRAW_ALT'],rows:rows(['L1_Q01_ROPE_AFTER','通過後的方向'],['L1_Q01_ROPE_REASON','原先預測的理由']),why:['依疊加原理，同時同處的兩列波位移作代數相加：＋1＋0.8＝＋1.8。','理想線性介質中，通過後各脈衝保持原波形，沿原方向繼續傳播。'],open:true},
 {id:'rope-b',title:'Q1｜案例B：等大反向脈衝相遇',take:'一度抵銷，並不表示兩列波永久消失。',target:'#draw-rope-b-q1',graphic:pulse(true),draw:['W_Q1_B_DRAW','W_Q1_B'],rows:[],why:['完全重疊時，對應位置的位移等大反向：＋1＋(−1)＝0，繩形暫時平直。','通過後仍可看到原來的兩個脈衝，各沿原方向傳播；波不會像物體碰撞般互相反彈。'],open:true},
 {id:'rope-plan',title:'Q2a｜比較重點與紀錄方式',take:'先決定觀察什麼，再選擇如何保留證據。',target:'#w-q2-plan',graphic:pulse(),rows:rows(['W_Q2_FOCUS','比較重點'],['W_Q2_RECORD','紀錄方法']),why:['可比較完全重疊時的合成位移、通過後的方向，或同時比較兩者。','保留相遇前、完全重疊、通過後的波形；數值須有正負號，方向須追蹤同一列脈衝。']},
 {id:'rope-data',title:'Q2b｜用觀察建立疊加規則',take:'合成位移會改變；每列波通過後仍繼續傳播。',target:'#rope-lab-evidence',graphic:pulse(true),rows:rows(['W_Q2_A_SUM','案例A：完全重疊'],['W_Q2_A_AFTER','案例A：通過後'],['W_Q2_B_SUM','案例B：完全重疊'],['W_Q2_B_AFTER','案例B：通過後']),why:['案例A：＋1＋0.8＝＋1.8，位移同向，發生建設性干涉。','案例B：＋1＋(−1)＝0，等大反向，完全重疊時發生完全破壞性干涉。','兩種情形都只改變當時的合成位移，不使原來的脈衝反彈或永久消失。']},
 {id:'water-first',title:'Q4｜把疊加規則用到水波',take:'「起伏大」要看振幅；「沒有起伏」要觀察完整週期。',target:'#water-observation-preview',graphic:period(false,'起伏較大位置')+period(true,'沒有起伏位置'),rows:rows(['W_Q4_LARGE','起伏大的初步解釋'],['W_Q4_ZERO','沒有起伏的初步解釋']),why:['兩列波在同一位置的振動情形相同，合成振幅增大；本模型各列振幅1，合成振幅2。','兩列波在同一位置始終等大反向，合成位移持續為0，合成振幅為0。','單一時刻位移為0，也可能只是通過平衡位置，不能據此判斷「一直不動」。'],open:true},
 {id:'water-period',title:'Q5a｜A1、B1的四個時刻與完整週期',take:'A1為完全建設性干涉；B1為完全破壞性干涉。',target:'#water-points-animation',waterPeriod:true,rows:rows(['W_Q5A_CONSTRUCTIVE','建設性干涉的位置'],['W_Q5A_DESTRUCTIVE','破壞性干涉的位置'],['W_Q5A_COMPARE','判斷證據']),why:['A1兩列位移相同，合成位移依序為0、＋2、0、−2；合成振幅為2。','B1兩列位移始終等大反向，整個週期的合成位移皆為0；合成振幅為0。','位移是某一時刻偏離平衡位置的量；振幅是振動時偏離平衡位置的最大距離。']},
 {id:'water-lines',title:'Q6｜從同類位置連成腹線與節線',take:'只計作圖框：腹線5條，節線6條。',target:'#draw-water-lines',graphic:waterLines(),draw:['W_Q6_DRAW'],rows:rows(['W_Q6_ALT','兩種線的數量'],['W_Q6_RULE','整體排列特徵']),why:['完全建設性干涉的位置連成腹線；完全破壞性干涉的位置連成節線。','中央1條腹線，兩側各2條腹線、3條節線。腹線與節線左右對稱、交錯排列，彼此不相交。','節線的合成位移持續為0，不代表兩列波或全場能量消失；波面仍持續傳播。']}
];
const mount=light?document.querySelector('#light-answer-key'):document.querySelector('#stage-3');if(!mount)return;
if(light)mount.replaceChildren();else for(const el of [...mount.children])if(!el.matches('.stage-actions,#completion-panel'))el.remove();
function response(q){
 const f=document.querySelector('[data-qid="'+q+'"]');
 if(f?.tagName==='SELECT')return f.value?f.selectedOptions[0].textContent.trim():'尚未填寫';
 if(f?.type==='radio'){const checked=[...document.querySelectorAll('[data-qid="'+q+'"]')].find(x=>x.checked);return checked?.closest('label')?.textContent.trim()||'尚未填寫';}
 if(f&&f.type!=='hidden')return f.value?.trim()||'尚未填寫';
 return state().responses?.[q]||'尚未填寫';
}
function state(){try{return JSON.parse(localStorage.getItem(C.resourceId+':'+C.schemaVersion))||{};}catch{return{};}}
function row(q,label){return `<tr data-answer-qids="${q}"><th scope="row">${e(label)}</th><td data-review-response="${q}"></td><td>${bold(key(q))}</td></tr>`;}
function table(rs){return `<table class="review-table"><thead><tr><th>原題</th><th>我的紀錄</th><th>參考答案</th></tr></thead><tbody>${rs.map(r=>row(...r)).join('')}</tbody></table>`;}
function drawing(g){const [q,alt]=g.draw;return `<figure class="review-my-drawing" data-answer-qids="${g.draw.join(' ')}"><figcaption>我的${g.open?'原先預測':'作圖'}${alt?'／文字紀錄':''}</figcaption><img data-review-drawing="${q}" alt="保留的學生作圖" hidden/><p data-review-drawing-empty="${q}"></p>${alt?`<p data-review-response="${alt}"></p>`:''}<p class="review-drawing-answer"><b>作圖重點：</b>${bold(key(q))}</p></figure>`;}
function waterTable(){return `<table class="review-table review-time-table"><caption>每格上方是我的選擇；粗體為參考答案，括號內為合成位移。</caption><thead><tr><th>位置</th>${['0','T/4','T/2','3T/4'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${['A1','B1'].map(p=>`<tr><th>${p}</th>${[0,1,2,3].map(i=>{const q='W_Q5A_'+p+'_'+i;return `<td data-answer-qids="${q}"><span data-review-response="${q}"></span><b>${p==='A1'?['0','最高（＋2）','0','最低（−2）'][i]:'0'}</b></td>`;}).join('')}</tr>`).join('')}</tbody></table>`;}
const holder=document.createElement('div');holder.className='answer-review';
for(const [i,g]of GROUPS.entries()){
 const card=document.createElement('article');card.className='panel review-group';card.id='review-'+g.id;card.setAttribute('data-pg-atomic','');card.setAttribute('data-pg-break-before','');
 let visual=g.photo?`<figure class="review-reference"><img class="review-photo" src="${g.photo}" alt="雙狹縫紅光屏幕實拍"/><figcaption>${e(g.credit)}</figcaption></figure>`:g.graphic?`<figure class="review-reference">${g.graphic}</figure>`:'';
 if(g.waterPeriod||g.period)visual=`<div class="review-period-plots">${period(false,g.period?'P':'A1',g.period)}${period(true,g.period?'Q':'B1',g.period)}${legend}</div>`;
 const reviewRows=g.period?`<div class="review-pair">${['P','Q'].map((p,j)=>`<section><h4>${p}類位置</h4>${table(g.rows.slice(j*3,j*3+3))}</section>`).join('')}</div>`:g.whole?`<div class="review-pair">${['中央亮紋','由中央向外'].map((p,j)=>`<section><h4>${p}</h4>${table(g.rows.slice(j*3,j*3+3))}</section>`).join('')}</div>`:table(g.rows);
 const body=(g.draw||visual)&&!g.period&&!g.waterPeriod?`<div class="review-main ${g.draw?'with-drawing':''}"><div class="review-evidence">${visual}${g.draw?drawing(g):''}</div><div class="review-records">${g.rows.length?reviewRows:''}<div class="review-why"><h4>為什麼？</h4><ol>${g.why.map(t=>'<li>'+bold(t)+'</li>').join('')}</ol></div></div></div>`:`${visual}${g.waterPeriod?waterTable():''}${reviewRows}<div class="review-why"><h4>為什麼？</h4><ol>${g.why.map(t=>'<li>'+bold(t)+'</li>').join('')}</ol></div>`;
 card.innerHTML=`${i===0&&!light?'<h2 id="stage-3-title" class="review-sr-only">答案與詳解</h2>':''}<header class="review-header"><div><p class="review-kicker">答案與詳解 ${i+1}／${GROUPS.length}</p><h3>${e(g.title)}</h3></div><label class="review-jump-label">切換題組<select aria-label="切換詳解題組">${GROUPS.map((x,j)=>`<option value="review-${x.id}" ${j===i?'selected':''}>${e(x.title)}</option>`).join('')}</select></label></header><p class="review-takeaway">${bold(g.take)}</p>${g.open?'<p class="review-open-note">預測與初步解釋保留原紀錄，請比較觀察後哪些想法需要修正。</p>':''}${body}<footer><button type="button" class="btn btn-ghost" data-review-back="${e(g.target)}">回看這段觀察</button><span>圖像、參考答案與理由一起對照</span></footer>`;
 if(g.waterPeriod){
  const layout=document.createElement('div');layout.className='review-water-cycle';
  const left=document.createElement('div'),right=document.createElement('div');
  const plots=card.querySelector('.review-period-plots'),why=card.querySelector('.review-why');
  plots.before(layout);layout.append(left,right);left.append(plots,why);
  for(const table of [...card.querySelectorAll(':scope>.review-table')])right.append(table);
 }
 holder.append(card);
}
light?mount.append(holder):mount.insertBefore(holder,mount.firstChild);
if(light){const download=document.querySelector('#download-panel');if(download)holder.lastElementChild.append(download);}
function refresh(){const s=state();for(const el of holder.querySelectorAll('[data-review-response]')){
  const q=el.dataset.reviewResponse,text=response(q),field=document.querySelector('[data-qid="'+q+'"]');
  if(el.tagName==='TD'&&EXPECT[q]&&field?.value===EXPECT[q]){
   el.replaceChildren();const status=document.createElement('b');status.className='review-match';status.textContent='✓ 與參考答案一致';
   const detail=document.createElement('details');detail.className='review-original';const summary=document.createElement('summary');summary.textContent='我的原作答';const p=document.createElement('p');p.textContent=text;detail.append(summary,p);el.append(status,detail);
  }else if(el.tagName==='TD'&&text.length>80){el.replaceChildren();const detail=document.createElement('details'),summary=document.createElement('summary'),p=document.createElement('p');detail.className='review-original';summary.textContent='展開我的原作答';p.textContent=text;detail.append(summary,p);el.append(detail);}
  else el.textContent=text;
 }
 for(const img of holder.querySelectorAll('[data-review-drawing]')){const q=img.dataset.reviewDrawing,u=s.drawings?.[q];img.hidden=!u;if(u&&img.src!==u)img.src=u;const empty=holder.querySelector('[data-review-drawing-empty="'+q+'"]');if(empty){empty.hidden=!!u;empty.textContent=u?'':'未保留作圖；可對照文字紀錄與參考圖。';}}
}
let timer;function schedule(){clearTimeout(timer);timer=setTimeout(refresh,450);}document.addEventListener('input',schedule);document.addEventListener('change',schedule);document.addEventListener('inquiry-drawing-changed',schedule);document.addEventListener('click',event=>{if(event.target.closest('[data-complete-stage],#complete-course'))schedule();});
function reveal(el){if(!el)return;const st=el.closest('[data-stage]');if(st?.hidden)document.querySelector('[data-nav="'+st.dataset.stage+'"],[data-target-stage="'+st.dataset.stage+'"]')?.click();setTimeout(()=>{CoursePager.reveal(el);el.setAttribute('tabindex','-1');el.focus({preventScroll:true});},100);}
for(const select of holder.querySelectorAll('select'))select.addEventListener('change',()=>reveal(document.getElementById(select.value)));
for(const button of holder.querySelectorAll('[data-review-back]'))button.addEventListener('click',()=>{const target=document.querySelector(button.dataset.reviewBack);if(!target)return;document.querySelector('.answer-review-backtrail')?.remove();const back=document.createElement('button');back.type='button';back.className='btn btn-ghost answer-review-backtrail';back.textContent='返回這題答案詳解';const host=target.closest('[data-pg-atomic],.question-card,.panel')||target.parentElement;host.prepend(back);back.addEventListener('click',()=>{back.remove();reveal(button.closest('.review-group'));});reveal(target);});
refresh();window.InquiryAnswerReview={refresh,groups:GROUPS.map(g=>({id:g.id,qids:[...g.rows.map(r=>r[0]),...(g.draw||[]),...(g.waterPeriod?['A1','B1'].flatMap(p=>[0,1,2,3].map(i=>'W_Q5A_'+p+'_'+i)):[])]}))};
})();
