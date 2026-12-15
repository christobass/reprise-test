export function estimate(settings, price, shipping, weight, volume, override) {
  const measure = Number(shipping==='air'?weight:volume);
  const exchange = Number(settings.cny_to_xof);
  if (!(Number(price)>0 && exchange>0 && measure>0)) return null;
  const freight=Math.ceil(measure*Number(shipping==='air'?settings.air_xof_kg:settings.sea_xof_m3));
  const purchase=Math.ceil(price*exchange);
  const cost=purchase+freight+Number(settings.extras_xof)+Number(settings.local_xof);
  const suggested=Math.ceil((cost/(1-settings.margin_pct/100))/500)*500;
  return {purchase,freight,cost,suggested,margin:(override||suggested)-cost};
}
