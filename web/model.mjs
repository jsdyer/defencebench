export const axes=['core','security','base'];
const bp=n=>Math.round(n*100);
export function scenario(query,config){
  const initial=config.presets[0], result={};
  for(const axis of axes){
    const value=query.get(axis);
    result[axis]=value&&/^\d+(\.\d{1,2})?$/.test(value)&&Number(value)<=config.limits[axis]?Number(value):initial[axis];
  }
  return result;
}
// A basis point (0.01%) of one million dollars equals $100.
export function calculate(millions,s){
  if(!Number.isSafeInteger(millions)||millions<=0||axes.some(k=>!Number.isFinite(s[k])||s[k]<0))throw Error('Invalid scenario');
  const [a,b,c]=axes.map(key=>bp(s[key]));
  return {gdp:millions*1e6,point:millions*1e4,core:a*millions*100,security:b*millions*100,
    base:c*millions*100,total:(a+b)*millions*100,gap:(a+b-c)*millions*100,share:(a+b)/100,pp:(a+b-c)/100};
}
export function exportSeries(release,s) {
  return ['release,year,gdp_cad,core_percent,broader_percent,baseline_percent,illustrative_core_cad,illustrative_broader_cad,scenario_cad,baseline_cad,difference_cad',
    ...Object.entries(release.millions).map(([year,n])=>{
      const d=calculate(n,s);
      return [release.released,year,d.gdp,s.core,s.security,s.base,d.core,d.security,d.total,d.base,d.gap].join(',');
    })].join('\r\n');
}
