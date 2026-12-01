import { useState } from "react";
import { Cascader } from "@breeze-design/react";
import type { CascaderOption } from "@breeze-design/react";

// All 34 provincial-level regions, each with a few representative cities.
type City = [label: string, value: string];
const regionData: Array<[label: string, value: string, cities: City[]]> = [
  ["北京市", "beijing", [["东城区", "dongcheng"], ["西城区", "xicheng"], ["朝阳区", "chaoyang"]]],
  ["天津市", "tianjin", [["和平区", "heping"], ["河东区", "hedong"], ["南开区", "nankai"]]],
  ["河北省", "hebei", [["石家庄市", "shijiazhuang"], ["唐山市", "tangshan"], ["保定市", "baoding"]]],
  ["山西省", "shanxi", [["太原市", "taiyuan"], ["大同市", "datong"], ["临汾市", "linfen"]]],
  ["内蒙古自治区", "neimenggu", [["呼和浩特市", "huhehaote"], ["包头市", "baotou"], ["赤峰市", "chifeng"]]],
  ["辽宁省", "liaoning", [["沈阳市", "shenyang"], ["大连市", "dalian"], ["鞍山市", "anshan"]]],
  ["吉林省", "jilin", [["长春市", "changchun"], ["吉林市", "jilinshi"], ["延边州", "yanbian"]]],
  ["黑龙江省", "heilongjiang", [["哈尔滨市", "haerbin"], ["齐齐哈尔市", "qiqihaer"], ["牡丹江市", "mudanjiang"]]],
  ["上海市", "shanghai", [["黄浦区", "huangpu"], ["徐汇区", "xuhui"], ["浦东新区", "pudong"]]],
  ["江苏省", "jiangsu", [["南京市", "nanjing"], ["苏州市", "suzhou"], ["无锡市", "wuxi"]]],
  ["浙江省", "zhejiang", [["杭州市", "hangzhou"], ["宁波市", "ningbo"], ["温州市", "wenzhou"]]],
  ["安徽省", "anhui", [["合肥市", "hefei"], ["芜湖市", "wuhu"], ["黄山市", "huangshan"]]],
  ["福建省", "fujian", [["福州市", "fuzhou"], ["厦门市", "xiamen"], ["泉州市", "quanzhou"]]],
  ["江西省", "jiangxi", [["南昌市", "nanchang"], ["九江市", "jiujiang"], ["赣州市", "ganzhou"]]],
  ["山东省", "shandong", [["济南市", "jinan"], ["青岛市", "qingdao"], ["烟台市", "yantai"]]],
  ["河南省", "henan", [["郑州市", "zhengzhou"], ["开封市", "kaifeng"], ["洛阳市", "luoyang"]]],
  ["湖北省", "hubei", [["武汉市", "wuhan"], ["宜昌市", "yichang"], ["襄阳市", "xiangyang"]]],
  ["湖南省", "hunan", [["长沙市", "changsha"], ["株洲市", "zhuzhou"], ["岳阳市", "yueyang"]]],
  ["广东省", "guangdong", [["广州市", "guangzhou"], ["深圳市", "shenzhen"], ["珠海市", "zhuhai"]]],
  ["广西壮族自治区", "guangxi", [["南宁市", "nanning"], ["桂林市", "guilin"], ["北海市", "beihai"]]],
  ["海南省", "hainan", [["海口市", "haikou"], ["三亚市", "sanya"], ["儋州市", "danzhou"]]],
  ["重庆市", "chongqing", [["渝中区", "yuzhong"], ["江北区", "jiangbei"], ["沙坪坝区", "shapingba"]]],
  ["四川省", "sichuan", [["成都市", "chengdu"], ["绵阳市", "mianyang"], ["乐山市", "leshan"]]],
  ["贵州省", "guizhou", [["贵阳市", "guiyang"], ["遵义市", "zunyi"], ["安顺市", "anshun"]]],
  ["云南省", "yunnan", [["昆明市", "kunming"], ["大理市", "dali"], ["丽江市", "lijiang"]]],
  ["西藏自治区", "xizang", [["拉萨市", "lasa"], ["日喀则市", "rikaze"], ["林芝市", "linzhi"]]],
  ["陕西省", "shaanxi", [["西安市", "xian"], ["宝鸡市", "baoji"], ["咸阳市", "xianyang"]]],
  ["甘肃省", "gansu", [["兰州市", "lanzhou"], ["天水市", "tianshui"], ["酒泉市", "jiuquan"]]],
  ["青海省", "qinghai", [["西宁市", "xining"], ["海东市", "haidong"], ["格尔木市", "geermu"]]],
  ["宁夏回族自治区", "ningxia", [["银川市", "yinchuan"], ["石嘴山市", "shizuishan"], ["吴忠市", "wuzhong"]]],
  ["新疆维吾尔自治区", "xinjiang", [["乌鲁木齐市", "wulumuqi"], ["克拉玛依市", "kelamayi"], ["喀什市", "kashi"]]],
  ["中国香港", "xianggang", [["香港岛", "xianggangdao"], ["九龙", "jiulong"], ["新界", "xinjie"]]],
  ["中国澳门", "aomen", [["澳门半岛", "aomenbandao"], ["氹仔", "dangzai"], ["路环", "luhuan"]]],
  ["中国台湾", "taiwan", [["台北市", "taibei"], ["高雄市", "gaoxiong"], ["台中市", "taizhong"]]],
];

const options: CascaderOption[] = regionData.map(([label, value, cities]) => ({
  label,
  value,
  children: cities.map(([cityLabel, cityValue]) => ({ label: cityLabel, value: cityValue })),
}));

export default function CascaderDemo() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <header style={{ marginBottom: "32px" }}>
        <h1 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "var(--breeze-text)" }}>Cascader</h1>
        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--breeze-text-2)" }}>Multi-level dropdown selector — all 34 provincial-level regions with sample cities.</p>
      </header>
      <section style={{ background: "var(--breeze-surface)", border: "1px solid var(--breeze-stroke)", borderRadius: "12px", padding: "24px" }}>
        <div style={{ width: "300px" }}>
          <Cascader options={options} value={value} onChange={(v) => setValue(v)} placeholder="Select region" clearable />
        </div>
      </section>
    </div>
  );
}
