// Economy simulation (harder-but-fair tune): Monte Carlo days using the
// shipped numbers. Spawn interval 17-29 game-sec over 840s day, basket
// ~1.95 items, margins from tuned wholesale, rent/wages/fuel/theft/
// spoilage/delivery wahala as expected daily costs.
const GRO = [ // [cost, price] tuned groceries
  [350,500],[800,1100],[3700,5000],[685,1000],[250,400],[300,500],[595,850],[395,600]];
const LIC = [[4950,7500],[5750,8800],[2000,3200],[2875,4500],[2425,3900],[2000,3400],
  [2650,4200],[7150,10500],[3100,5000],[2425,4000],[1775,2900],[1550,2600],[775,1400]];
const avg = a => a.reduce((x,y)=>x+y,0)/a.length;
const groPrice = avg(GRO.map(x=>x[1])), groCost = avg(GRO.map(x=>x[0]));
const licPrice = avg(LIC.map(x=>x[1])), licCost = avg(LIC.map(x=>x[0]));
function sim({days=14, demandMul=1, licShare=0, wages=0, rent=11000, licenceRenewal=0,
              priceMul=1, serveRate=0.82, serveCap=16, runs=400}) {
  const out=[];
  for(let r=0;r<runs;r++){
    let cash=70000-32000-14000; // furniture + first stock
    let sales=0, served=0, profitDays=0;
    for(let d=1;d<=days;d++){
      const arrivals=840/((21+Math.random()*14)/demandMul)*0.86; // evening taper
      const customers=Math.min(serveCap,arrivals*serveRate)*(0.88+Math.random()*0.24); // checkout/stocking bottleneck
      const basket=1.64*(priceMul>1.08?0.82:1);
      const items=customers*basket;
      const rev=items*((1-licShare)*groPrice+licShare*licPrice)*priceMul;
      const cogs=items*((1-licShare)*groCost+licShare*licCost)*(0.97+Math.random()*0.08); // supplier market
      const theft=rev*0.018, spoilage=rev*0.012, delivery=rev*0.008, fuel=900+Math.random()*900;
      const rentDay=(d>=5&&(d-5)%4===0)?rent:0;
      const licDay=(d%7===0)?licenceRenewal:0;
      const net=rev-cogs-theft-spoilage-delivery-fuel-wages-rentDay-licDay;
      if(net>0)profitDays++;
      cash+=net; sales+=rev; served+=customers;
    }
    out.push({cash,sales,served,profitDays});
  }
  const med=k=>out.map(o=>o[k]).sort((a,b)=>a-b)[runs>>1];
  return {cash:Math.round(med('cash')),sales:Math.round(med('sales')),
    served:Math.round(med('served')),profitDays:med('profitDays'),
    dailyNet:Math.round((med('cash')-24000)/days)};
}
const scenarios={
 'early solo groceries':sim({}),
 'early price +15% (refusals)':sim({priceMul:1.15,serveRate:0.74}),
 'mid: 1 licence + cashier':sim({demandMul:1.1,licShare:0.16,wages:3400,licenceRenewal:4000,serveCap:26}),
 'expanded: 2 licences + 3 staff':sim({demandMul:1.3,licShare:0.28,wages:9500,rent:14000,licenceRenewal:9000,serveRate:0.9,serveCap:34}),
 'superstore: 3 licences + 5 staff':sim({demandMul:1.55,licShare:0.36,wages:16000,rent:19000,licenceRenewal:14000,serveRate:0.93,serveCap:44}),
};
console.log('grocery avg price/cost',Math.round(groPrice),Math.round(groCost),
  'margin',Math.round((1-groCost/groPrice)*100)+'%');
console.log('licence avg price/cost',Math.round(licPrice),Math.round(licCost),
  'margin',Math.round((1-licCost/licPrice)*100)+'%');
for(const [k,v] of Object.entries(scenarios))
  console.log(k.padEnd(36),`14d sales ₦${v.sales.toLocaleString()} served ${v.served} cash ₦${v.cash.toLocaleString()} dailyNet ₦${v.dailyNet.toLocaleString()} profitDays ${v.profitDays}/14`);
console.log('expansion ₦60,000 at 7pts; superstore ₦130,000 at 12pts; licences bags15k/toys19k/elec32k/beauty13k, renew 4k/5k/8.5k/3.5k per 7d');
