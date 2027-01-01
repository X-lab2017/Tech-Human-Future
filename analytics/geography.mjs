// Trusted first-level fields only. Never infer a province from a city or a prefix.
const codes = new Map(), names = new Map();
for (const [digits,iso,zh,...aliases] of [
  ['11','BJ','北京市','Beijing'], ['12','TJ','天津市','Tianjin'],
  ['13','HE','河北省','Hebei'], ['14','SX','山西省','Shanxi'],
  ['15','NM','内蒙古自治区','内蒙古','Inner Mongolia','Nei Mongol'],
  ['21','LN','辽宁省','Liaoning'], ['22','JL','吉林省','Jilin'],
  ['23','HL','黑龙江省','Heilongjiang'], ['31','SH','上海市','Shanghai'],
  ['32','JS','江苏省','Jiangsu'], ['33','ZJ','浙江省','Zhejiang'],
  ['34','AH','安徽省','Anhui'], ['35','FJ','福建省','Fujian'],
  ['36','JX','江西省','Jiangxi'], ['37','SD','山东省','Shandong'],
  ['41','HA','河南省','Henan'], ['42','HB','湖北省','Hubei'],
  ['43','HN','湖南省','Hunan'], ['44','GD','广东省','Guangdong'],
  ['45','GX','广西壮族自治区','广西','Guangxi'], ['46','HI','海南省','Hainan'],
  ['50','CQ','重庆市','Chongqing'], ['51','SC','四川省','Sichuan'],
  ['52','GZ','贵州省','Guizhou'], ['53','YN','云南省','Yunnan'],
  ['54','XZ','西藏自治区','西藏','Tibet','Xizang'], ['61','SN','陕西省','Shaanxi'],
  ['62','GS','甘肃省','Gansu'], ['63','QH','青海省','Qinghai'],
  ['64','NX','宁夏回族自治区','宁夏','Ningxia'],
  ['65','XJ','新疆维吾尔自治区','新疆','Xinjiang']
]) {
  const key = 'CN-'+digits;
  for (const code of [digits,iso,key,'CN-'+iso]) codes.set(code,key);
  for (const name of [zh,zh.replace(/[省市]$/,''),...aliases]) names.set(name,key);
}

export function province({regionCode,region}) {
  const code = codes.get(regionCode), name = names.get(region);
  if (regionCode == null || regionCode === '') return name || 'XX';
  if (!code || (name && name !== code)) return 'XX';
  return code;
}
