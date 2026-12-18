import type {
  Character,
  CityId,
  RarityTier,
  SpecialtyKey,
  TreasureRecommendation,
  WikiTreasure,
} from '../types';
import { ITEM_NAME_VI, translateGameTextVi } from './viTranslator';

/**
 * Safe image proxy URL builder (server whitelists strictly patchwiki.biligame.com/images/jiangnan/).
 */
export function toProxiedWikiImage(url?: string): string | undefined {
  if (!url) return undefined;
  if (!url.startsWith('https://patchwiki.biligame.com/images/jiangnan/')) {
    return undefined;
  }
  return `/api/wiki/img?url=${encodeURIComponent(url)}`;
}

/**
 * Curated Vietnamese names for official Biligame Wiki buildings (production, commercial,
 * residential, entertainment, and signature wonders).
 */
export const BUILDING_NAME_VI: Record<string, string> = {
  // Production
  '农田': 'Ruộng Lúa',
  '改良农田': 'Ruộng Cải Tiến',
  '林场': 'Lâm Trường',
  '锯木厂': 'Xưởng Cưa Gỗ',
  '造纸厂': 'Xưởng Làm Giấy',
  '油纸厂': 'Xưởng Giấy Dầu',
  '餐馆': 'Quán Ăn',
  '鱼塘': 'Ao Cá',
  '蟹塘': 'Ao Cua',
  '棉花田': 'Ruộng Bông',
  '织布坊': 'Xưởng Dệt Vải',
  '标布作坊': 'Xưởng Vải Tiêu Bố',
  '裁缝铺': 'Tiệm May',
  '子衿衣阁': 'Tử Khâm Y Các',
  '养蚕场': 'Trại Nuôi Tằm',
  '丝织坊': 'Xưởng Dệt Lụa',
  '绣坊': 'Xưởng Thêu',
  '云锦织坊': 'Xưởng Dệt Vân Cẩm',
  '黏土矿': 'Mỏ Đất Sét',
  '瓷窑': 'Lò Gốm Sứ',
  '木炭店': 'Tiệm Than Củi',
  '烧炭厂': 'Xưởng Đốt Than',
  '药田': 'Ruộng Thảo Dược',
  '草药田': 'Ruộng Thảo Dược',
  '炼丹炉': 'Lò Luyện Đan',
  '茶园': 'Vườn Trà',
  '炒茶坊': 'Xưởng Sao Trà',
  '竹林': 'Rừng Tre',
  '漆树林': 'Rừng Sơn Ta',
  '桐油种植园': 'Vườn Trẩu (Dầu Trẩu)',
  '盐田': 'Ruộng Muối',
  '盐井': 'Giếng Muối',
  '铁矿场': 'Mỏ Sắt',
  '冶铁工坊': 'Xưởng Luyện Sắt',
  '兵器工坊': 'Xưởng Binh Khí',
  '采石场': 'Mỏ Đá Thiệp',
  '徽墨作坊': 'Xưởng Mực Huy',
  '澄纸作坊': 'Xưởng Giấy Trừng',
  '汪笔作坊': 'Xưởng Bút Uông',
  '砚台作坊': 'Xưởng Nghiên Mực',
  '雕刻行': 'Xưởng Điêu Khắc',
  '印刷厂': 'Xưởng In Ấn',
  '香粉厂': 'Xưởng Phấn Thơm',
  '扇子工坊': 'Xưởng Làm Quạt',
  '伞坊': 'Xưởng Làm Ô Dù',
  '灯笼工坊': 'Xưởng Đèn Lồng',
  '玉器工坊': 'Xưởng Ngọc Khí',
  '海月池塘': 'Ao Nuôi Hải Nguyệt',
  '琥珀酒坊': 'Tửu Phường Hổ Phách',
  '花簪制坊': 'Xưởng Chế Tác Trâm Hoa',
  '锦绣饰坊': 'Xưởng Trang Sức Cẩm Tú',
  '养鸭场': 'Trại Nuôi Vịt',
  '养猪场': 'Trại Nuôi Lợn',
  '羊圈': 'Chuồng Cừu',
  '油菜花田': 'Ruộng Hoa Cải Dầu',
  '制鞋坊': 'Xưởng Đóng Giày',
  '酱坊': 'Xưởng Xì Dầu',
  '腐乳坊': 'Xưởng Chao Đậu Phụ',
  '豆坊': 'Xưởng Đậu',
  '越瓷窑': 'Lò Gốm Việt Từ',
  '珍珠池': 'Ao Nuôi Trai Ngọc',

  // Commercial & Shops
  '水井': 'Giếng Nước',
  '画室': 'Phòng Tranh',
  '家具铺': 'Cửa Hàng Nội Thất',
  '瓦片店': 'Cửa Hàng Gạch Ngói',
  '窗纸店': 'Cửa Hàng Giấy Dán Cửa Sổ',
  '成衣店': 'Cửa Hàng Quần Áo',
  '药铺': 'Hiệu Thuốc',
  '油店': 'Cửa Hàng Dầu',
  '灯笼店': 'Cửa Hàng Đèn Lồng',
  '折扇店': 'Cửa Hàng Quạt Xếp',
  '团扇店': 'Cửa Hàng Quạt Tròn',
  '瓷器店': 'Cửa Hàng Đồ Sứ',
  '雨伞店': 'Cửa Hàng Ô Dù',
  '茶叶店': 'Cửa Hàng Bán Trà',
  '布匹店': 'Tiệm Vải Bông',
  '丝绸店': 'Tiệm Lụa Tơ Tằm',
  '标布店': 'Tiệm Vải Tiêu Bố',
  '书局': 'Thư Cục',
  '寿材店': 'Tiệm Quan Tài (Thọ Tài Điếm)',
  '渔具店': 'Tiệm Ngư Cụ',
  '铜镜店': 'Tiệm Gương Đồng',
  '兵器铺子': 'Tiệm Binh Khí',
  '采灵画坊': 'Thải Linh Họa Phường',
  '漕运商会': 'Tào Vận Thương Hội',
  '澄纸铺': 'Tiệm Giấy Trừng',
  '点墨行': 'Điểm Mặc Hành',
  '工艺品店': 'Tiệm Đồ Thủ Công Mỹ Nghệ',
  '花窗店': 'Tiệm Hoa Song',
  '黄酒铺子': 'Tiệm Rượu Hoàng Tửu',
  '徽墨铺': 'Tiệm Mực Huy',
  '商栈': 'Thương Trạm Hàng Châu',
  '商行': 'Thương Hành',

  // Residential
  '民宅': 'Nhà Dân',
  '宅邸': 'Phủ Đệ Tri Phủ',
  '客栈': 'Khách Điếm',

  // Iconic Entertainment & Wonders
  '琉璃宝塔': 'Lưu Ly Bảo Tháp',
  '东园': 'Đông Viên',
  '雷峰塔': 'Tháp Lôi Phong',
  '断桥残雪': 'Đoạn Kiều Tàn Tuyết',
  '白堤纪念碑': 'Bia Kỷ Niệm Bạch Đê',
  '安乐塔': 'Tháp An Lạc',
  '八脚牌楼': 'Bát Cước Bài Lâu',
  '八字桥': 'Cầu Bát Tự',
  '习武沙地': 'Tập Võ Sa Địa',
  '书院': 'Thư Viện',
  '戏台': 'Hí Đài (Sân Khấu Kịch)',
  '茶楼': 'Trà Lâu',
  '藏书阁': 'Tàng Thư Các',
  '天一阁': 'Thiên Nhất Các',
  '兰亭': 'Lan Đình',
  '常胜武馆': 'Thường Thắng Võ Quán',
  '芭蕉庭院': 'Đình Viện Ba Tiêu',
  '避暑阁': 'Tỵ Thử Các',
  '草堂': 'Thảo Đường',
  '八仙灯': 'Đèn Bát Tiên',
  '八方渡': 'Bến Đò Bát Phương',
  '百川码头': 'Bến Thuyền Bách Xuyên',
};

const BUILDING_SUFFIX_MAP: Array<[RegExp, string]> = [
  [/作坊$/, 'Xưởng'],
  [/工坊$/, 'Xưởng'],
  [/铺子$/, 'Tiệm'],
  [/铺$/, 'Tiệm'],
  [/店$/, 'Cửa Hàng'],
  [/坊$/, 'Phường'],
  [/馆$/, 'Quán'],
  [/楼$/, 'Lâu'],
  [/阁$/, 'Các'],
  [/亭$/, 'Đình'],
  [/桥$/, 'Cầu'],
  [/塔$/, 'Tháp'],
  [/庙$/, 'Miếu'],
  [/寺$/, 'Chùa'],
  [/院$/, 'Viện'],
  [/园$/, 'Viên'],
  [/堂$/, 'Đường'],
  [/行$/, 'Hành'],
  [/摊$/, 'Quầy'],
  [/场$/, 'Trại / Trường'],
  [/池$/, 'Ao'],
  [/塘$/, 'Đầm / Ao'],
  [/田$/, 'Ruộng'],
  [/林$/, 'Rừng'],
  [/窑$/, 'Lò Gốm'],
  [/码头$/, 'Bến Thuyền'],
  [/渡$/, 'Bến Đò'],
  [/树$/, 'Cây'],
];

export function getBuildingNameVi(nameZh: string): string {
  if (BUILDING_NAME_VI[nameZh]) return BUILDING_NAME_VI[nameZh];
  // Check if the prefix matches a known item name
  for (const [re, viType] of BUILDING_SUFFIX_MAP) {
    if (re.test(nameZh)) {
      const stem = nameZh.replace(re, '');
      if (ITEM_NAME_VI[stem]) {
        return `${viType} ${ITEM_NAME_VI[stem]}`;
      }
      return `${viType} ${nameZh}`;
    }
  }
  return nameZh;
}

export function getTreasureNameVi(nameZh: string): string {
  const MAP: Record<string, string> = {
    '凤凰': 'Phượng Hoàng',
    '汉宫春晓图': 'Hán Cung Xuân Hiểu Đồ',
    '节寰剑': 'Tiết Hoàn Kiếm',
    '般若经': 'Bát Nhã Kinh',
    '虎头铡': 'Hổ Đầu Trảm',
    '湖神石': 'Hồ Thần Thạch',
    '虎头湛金枪': 'Hổ Đầu Trạm Kim Thương',
    '龟壳': 'Mai Rùa (Quy Xác)',
    '浑不似': 'Hồn Bất Tự (Đàn Tỳ Bà)',
    '父乙簋': 'Phụ Ất Quỹ',
    '北斗挂坠': 'Bắc Đẩu Quải Trụy',
    '蝴蝶佩·右': 'Hồ Điệp Bội · Hữu',
    '蝴蝶佩·左': 'Hồ Điệp Bội · Tả',
    '江南春图': 'Giang Nam Xuân Đồ',
    '缰绳': 'Dây Cương Ngựa',
    '虎蹲炮': 'Hổ Tồn Pháo',
    '广陵散': 'Quảng Lăng Tán',
    '白龙马': 'Bạch Long Mã',
    '降龙木': 'Giáng Long Mộc',
    '东坡肉': 'Thịt Đông Pha',
    '清明上河图': 'Thanh Minh Thượng Hà Đồ',
    '李花枝': 'Cành Hoa Lý',
    '黎锦': 'Gấm Lê Cẩm',
    '桃花枝': 'Cành Hoa Đào',
    '梅花枝': 'Cành Hoa Mai',
    '离骚': 'Ly Tao',
    '银杯': 'Chén Bạc (Ngân Bôi)',
    '斩仙剑': 'Trảm Tiên Kiếm',
    '孝头髻': 'Hiếu Đầu Kế',
    '太湖石': 'Thái Hồ Thạch',
    '破蒲扇': 'Quạt Bồ Rách',
    '兰亭集序': 'Lan Đình Tập Tự',
    '洛阳牡丹': 'Lạc Dương Mẫu Đơn',
    '孔雀石': 'Khổng Tước Thạch',
    '透光镜': 'Thấu Quang Kính',
    '玉算盘': 'Bàn Tính Ngọc',
    '丈八蛇矛': 'Trượng Bát Xà Mâu',
    '羽扇': 'Quạt Lông Vũ',
    '皇后凤冠': 'Hoàng Hậu Phượng Quan',
    '藏书印': 'Tàng Thư Ấn',
    '白玉观音': 'Bạch Ngọc Quan Âm',
    '铜火铳': 'Đồng Hỏa Súng',
    '打神鞭': 'Đả Thần Tiên',
    '缚龙索': 'Phược Long Tác',
    '太极图': 'Thái Cực Đồ',
    '青铜爵': 'Thanh Đồng Tước',
    '风火轮': 'Phong Hỏa Luân',
    '啸天犬': 'Khiếu Thiên Khuyển',
    '鸡缸杯': 'Kê Cang Bôi',
    '澄泥砚': 'Trừng Nê Nghiên',
    '焦尾琴': 'Tiêu Vĩ Cầm',
  };
  return MAP[nameZh] || nameZh;
}

/**
 * Product source & clear Vietnamese description map ("sản vật đó là gì, sản xuất tại đâu").
 */
interface ProductMeta {
  whatIsItVi: string;
  producedAtVi: string;
  cities: CityId[];
}

const PRODUCT_META_MAP: Record<string, ProductMeta> = {
  '蔬菜': {
    whatIsItVi: 'Nông sản tươi cơ bản, nguyên liệu chính nấu Món ăn tại Quán ăn.',
    producedAtVi: 'Ruộng Lúa (农田) / Ruộng Cải Tiến (改良农田)',
    cities: ['yingtian', 'suzhou', 'hangzhou', 'songjiang'],
  },
  '菜肴': {
    whatIsItVi: 'Lương thực nấu chín tiêu hao ở hầu hết hoạt động xây dựng, sản xuất và đi thám hiểm.',
    producedAtVi: 'Quán Ăn (餐馆)',
    cities: ['yingtian', 'suzhou', 'hangzhou', 'songjiang', 'huizhou', 'yangzhou', 'shaoxing', 'ningbo'],
  },
  '肉类': {
    whatIsItVi: 'Thịt tươi dùng để chế biến Món ăn và hoàn thành đơn giao thương.',
    producedAtVi: 'Ao Cá (鱼塘) / Trại Vịt / Trại Lợn',
    cities: ['yingtian', 'suzhou', 'hangzhou'],
  },
  '原木': {
    whatIsItVi: 'Gỗ tròn khai thác từ rừng, nguyên liệu làm Gỗ ván, Giấy và xây công trình.',
    producedAtVi: 'Lâm Trường (林场)',
    cities: ['yingtian', 'suzhou', 'hangzhou', 'huizhou'],
  },
  '木板': {
    whatIsItVi: 'Gỗ xẻ thành tấm dùng để xây nhà, nâng cấp công trình và buôn tại Kiến Tài Thương Trạm.',
    producedAtVi: 'Xưởng Cưa Gỗ (锯木厂)',
    cities: ['yingtian', 'suzhou', 'hangzhou'],
  },
  '纸': {
    whatIsItVi: 'Giấy viết và giấy sinh hoạt, nguyên liệu làm Giấy dầu, Quạt và Sách.',
    producedAtVi: 'Xưởng Làm Giấy (造纸厂)',
    cities: ['yingtian', 'suzhou', 'hangzhou'],
  },
  '油纸': {
    whatIsItVi: 'Giấy tẩm dầu chống thấm dùng làm Ô giấy dầu, Đèn lồng và bán tại Kiến Tài Thương Trạm.',
    producedAtVi: 'Xưởng Giấy Dầu (油纸厂)',
    cities: ['yingtian', 'hangzhou'],
  },
  '棉花': {
    whatIsItVi: 'Sợi bông thô thu hoạch từ ruộng, nguyên liệu dệt Vải bông.',
    producedAtVi: 'Ruộng Bông (棉花田)',
    cities: ['yingtian', 'suzhou'],
  },
  '黑核棉': {
    whatIsItVi: 'Giống bông đen đặc sản vùng Tùng Giang, nguyên liệu dệt vải Tiêu Bố thượng hạng.',
    producedAtVi: 'Ruộng Cải Tiến (改良农田 · Tùng Giang)',
    cities: ['songjiang'],
  },
  '布': {
    whatIsItVi: 'Vải dệt từ bông dùng may Quần áo và vật tư xây dựng.',
    producedAtVi: 'Xưởng Dệt Vải (织布坊)',
    cities: ['yingtian', 'suzhou'],
  },
  '标布': {
    whatIsItVi: 'Loại vải bông thượng hạng nức tiếng của Tùng Giang thời Minh.',
    producedAtVi: 'Xưởng Vải Tiêu Bố (标布作坊)',
    cities: ['songjiang'],
  },
  '成衣': {
    whatIsItVi: 'Quần áo may sẵn dùng bán tại Tiện Dân Thương Trạm (lợi nhuận/giờ cực cao).',
    producedAtVi: 'Tiệm May (裁缝铺)',
    cities: ['yingtian', 'suzhou', 'songjiang'],
  },
  '蚕丝': {
    whatIsItVi: 'Sợi tơ rút từ kén tằm, nguyên liệu cốt lõi để dệt Lụa tại Tô Châu.',
    producedAtVi: 'Trại Nuôi Tằm (养蚕场)',
    cities: ['suzhou'],
  },
  '丝绸': {
    whatIsItVi: 'Lụa tơ tằm bóng mịn, nguyên liệu thêu Đồ thêu và làm Quạt tròn.',
    producedAtVi: 'Xưởng Dệt Lụa (丝织坊)',
    cities: ['suzhou'],
  },
  '刺绣': {
    whatIsItVi: 'Tranh thêu Tô Tú tinh xảo — mặt hàng lời nhất/giờ tại Đặc Sản Thương Trạm Hàng Châu.',
    producedAtVi: 'Xưởng Thêu (绣坊)',
    cities: ['suzhou'],
  },
  '草药': {
    whatIsItVi: 'Cây thuốc Đông y dùng luyện Đan hoàn và bán tại Tiện Dân Thương Trạm.',
    producedAtVi: 'Ruộng Thảo Dược (草药田)',
    cities: ['suzhou', 'hangzhou'],
  },
  '丹丸': {
    whatIsItVi: 'Đan dược luyện từ thảo dược và than củi, giá trị cao trong giao thương.',
    producedAtVi: 'Lò Luyện Đan (炼丹炉)',
    cities: ['suzhou'],
  },
  '木炭': {
    whatIsItVi: 'Than củi dùng để nung Gốm sứ, luyện Đan và buôn tại Kiến Tài Thương Trạm.',
    producedAtVi: 'Tiệm Than Củi / Xưởng Đốt Than (烧炭厂)',
    cities: ['suzhou', 'hangzhou'],
  },
  '黏土': {
    whatIsItVi: 'Đất sét khai thác từ mỏ dùng nung Đồ sứ và buôn tại Kiến Tài Thương Trạm.',
    producedAtVi: 'Mỏ Đất Sét (黏土矿)',
    cities: ['yingtian', 'suzhou', 'hangzhou'],
  },
  '瓷器': {
    whatIsItVi: 'Đồ gốm sứ tráng men tinh xảo, dùng cho Văn Hóa Thương Trạm và đơn hàng lớn.',
    producedAtVi: 'Lò Gốm Sứ (瓷窑)',
    cities: ['suzhou', 'hangzhou'],
  },
  '茶叶': {
    whatIsItVi: 'Lá trà xanh đặc sản Hàng Châu (Long Tỉnh), bán tại Phổ Thông Thương Trạm và Tiệm Trà.',
    producedAtVi: 'Vườn Trà (茶园)',
    cities: ['hangzhou', 'huizhou'],
  },
  '竹子': {
    whatIsItVi: 'Tre trúc tươi làm nan Quạt xếp, Đèn lồng, Giấy và buôn tại Đặc Sản Thương Trạm.',
    producedAtVi: 'Rừng Tre (竹林)',
    cities: ['hangzhou', 'huizhou'],
  },
  '折扇': {
    whatIsItVi: 'Quạt xếp thủ công Hàng Châu làm từ tre và giấy, mặt hàng chủ lực Đặc Sản Thương Trạm.',
    producedAtVi: 'Xưởng Làm Quạt (折扇工坊)',
    cities: ['hangzhou'],
  },
  '团扇': {
    whatIsItVi: 'Quạt tròn bọc lụa tinh tế, giá bán rất cao tại Đặc Sản Thương Trạm.',
    producedAtVi: 'Xưởng Quạt Tròn (团扇工坊)',
    cities: ['hangzhou'],
  },
  '盐': {
    whatIsItVi: 'Muối biển Tùng Giang — tài nguyên cốt lõi vận hành Thương Nhân Muối và Tào Vận.',
    producedAtVi: 'Ruộng Muối (盐田)',
    cities: ['songjiang'],
  },
  '徽墨': {
    whatIsItVi: 'Mực thỏi trứ danh thuộc Văn Phòng Tứ Bảo Huy Châu, dùng để vận hành Gia Tộc Huy Thương.',
    producedAtVi: 'Xưởng Mực Huy (徽墨作坊)',
    cities: ['huizhou'],
  },
  '澄纸': {
    whatIsItVi: 'Giấy Trừng Tâm Đường thượng hạng đặc sản Huy Châu.',
    producedAtVi: 'Xưởng Giấy Trừng (澄纸作坊)',
    cities: ['huizhou'],
  },
  '生漆': {
    whatIsItVi: 'Nhựa sơn ta tự nhiên dùng chế tác đồ sơn mài và nội thất cao cấp.',
    producedAtVi: 'Rừng Sơn Ta (漆树林)',
    cities: ['huizhou'],
  },
  '桐油': {
    whatIsItVi: 'Dầu ép từ hạt trẩu dùng quét thuyền gỗ, chống thấm giấy dầu và gỗ.',
    producedAtVi: 'Vườn Trẩu (桐油种植园)',
    cities: ['huizhou', 'yingtian'],
  },
  '兵器': {
    whatIsItVi: 'Binh khí rèn từ sắt dùng phòng thủ Oa khấu và kích hoạt thiên phú Từ Đạt.',
    producedAtVi: 'Xưởng Binh Khí (兵器工坊)',
    cities: ['songjiang', 'yingtian'],
  },
  '玉器': {
    whatIsItVi: 'Đồ ngọc chạm khắc tinh xảo đặc trưng của Dương Châu Phủ.',
    producedAtVi: 'Xưởng Ngọc Khí (玉器工坊)',
    cities: ['yangzhou'],
  },
  '越瓷': {
    whatIsItVi: 'Gốm thanh từ Việt Diêu nổi danh vùng Thiệu Hưng.',
    producedAtVi: 'Lò Gốm Việt Từ (越瓷窑)',
    cities: ['shaoxing'],
  },
  '海月壳': {
    whatIsItVi: 'Vỏ sò Hải Nguyệt óng ánh khai thác tại Ninh Ba, dùng khảm cửa sổ và đồ thủ công.',
    producedAtVi: 'Ao Nuôi Hải Nguyệt (海月池塘)',
    cities: ['ningbo'],
  },
  '白醪酒': {
    whatIsItVi: 'Rượu nếp ngọt Bạch Giao đặc sản Thiệu Hưng.',
    producedAtVi: 'Tửu Phường Hổ Phách (琥珀酒坊)',
    cities: ['shaoxing'],
  },
  '加饭酒': {
    whatIsItVi: 'Rượu Hoàng Tửu Gia Phạn đậm đà đặc sản Thiệu Hưng.',
    producedAtVi: 'Tửu Phường Hổ Phách (琥珀酒坊)',
    cities: ['shaoxing'],
  },
  '元红酒': {
    whatIsItVi: 'Rượu Hoàng Tửu Nguyên Hồng truyền thống của vùng Giám Hồ.',
    producedAtVi: 'Tửu Phường Hổ Phách (琥珀酒坊)',
    cities: ['shaoxing'],
  },
  '善酿酒': {
    whatIsItVi: 'Rượu Hoàng Tửu Thiện Nhưỡng ủ rượu chồng rượu thượng hạng.',
    producedAtVi: 'Tửu Phường Hổ Phách (琥珀酒坊)',
    cities: ['shaoxing'],
  },
  '石雕': {
    whatIsItVi: 'Tác phẩm điêu khắc đá Huy Châu dùng trong kiến trúc và Huy Thương.',
    producedAtVi: 'Xưởng Điêu Khắc (雕刻行)',
    cities: ['huizhou', 'songjiang'],
  },
  '木雕': {
    whatIsItVi: 'Tác phẩm điêu khắc gỗ tinh xảo của nghệ nhân Giang Nam.',
    producedAtVi: 'Xưởng Điêu Khắc (雕刻行)',
    cities: ['huizhou', 'songjiang'],
  },
  '竹雕': {
    whatIsItVi: 'Tác phẩm chạm khắc trên tre trúc cổ điển.',
    producedAtVi: 'Xưởng Điêu Khắc (雕刻行)',
    cities: ['huizhou'],
  },
  '砖雕': {
    whatIsItVi: 'Gạch chạm nổi trang trí cổng nhà và từ đường Huy Châu.',
    producedAtVi: 'Xưởng Điêu Khắc (雕刻行)',
    cities: ['huizhou'],
  },
  '花簪': {
    whatIsItVi: 'Trâm cài tóc đính hoa tinh xảo, mặt hàng thủ công mỹ nghệ cao cấp.',
    producedAtVi: 'Xưởng Chế Tác Trâm Hoa (花簪制坊)',
    cities: ['yangzhou', 'suzhou'],
  },
  '莲藕': {
    whatIsItVi: 'Ngó sen tươi thu hái từ đầm sen khi đi thám hiểm — nổi tiếng với lời tựa “Ngó đứt tơ còn vương (Ngẫu đoạn ti liên)”.',
    producedAtVi: 'Thu thập tại Đầm Sen (Thám hiểm Dịch Trạm Ứng Thiên / Tô Châu / Hàng Châu)',
    cities: ['yingtian', 'suzhou', 'hangzhou'],
  },
};

export function resolveProductMetadata(
  nameZh: string,
  nameVi: string,
  kind: 'product' | 'exploration',
  obtainVi: string,
  buildingByProduct: Map<string, { nameVi: string; nameZh: string; cities: CityId[] }>
): { whatIsItVi: string; producedAtVi: string; producedCities: CityId[] } {
  const curated = PRODUCT_META_MAP[nameZh];
  if (curated) {
    return {
      whatIsItVi: curated.whatIsItVi,
      producedAtVi: curated.producedAtVi
        .replace(/\s*\([^)]*[\u4e00-\u9fff][^)]*\)/g, '')
        .trim(),
      producedCities: curated.cities,
    };
  }

  const matchedBuilding = buildingByProduct.get(nameZh);
  if (matchedBuilding) {
    return {
      whatIsItVi: `Sản vật sản xuất ${nameVi} dùng cho xây dựng, nâng cấp công trình và giao thương trong Giang Nam.`,
      producedAtVi: matchedBuilding.nameVi,
      producedCities: matchedBuilding.cities,
    };
  }

  if (kind === 'product') {
    return {
      whatIsItVi: `Sản vật thủ công / thương mại ${nameVi} dùng hoàn thành đơn hàng, nâng cấp công trình và giao dịch Thương Hành.`,
      producedAtVi: 'Xưởng sản xuất chuyên biệt / Thương Hành địa phương',
      producedCities: [],
    };
  }

  return {
    whatIsItVi: `Vật phẩm thám hiểm & đạo cụ ${nameVi} dùng hoàn thành nhiệm vụ Dịch Trạm, đổi thưởng và chế tác đặc biệt.`,
    producedAtVi: obtainVi || 'Thu thập trong bản đồ Thám hiểm Dịch Trạm',
    producedCities: [],
  };
}

/**
 * Universal Top-Tier Treasures (Trân bảo phổ thông mạnh nhất) used to recommend
 * optimal builds for ANY character — alongside their Exclusive Treasure if they have one!
 */
interface UniversalTreasureSpec {
  nameVi: string;
  nameZh: string;
  rarity: RarityTier;
  stat: SpecialtyKey;
  primaryBonusVi: string;
  effectVi: string;
}

const UNIVERSAL_TREASURES: Record<SpecialtyKey, UniversalTreasureSpec[]> = {
  construction: [
    {
      nameVi: 'Đả Thần Tiên',
      nameZh: '打神鞭',
      rarity: 'thien',
      stat: 'construction',
      primaryBonusVi: 'Xây dựng +256 · Nông mục +110',
      effectVi: 'Tăng 10% chỉ số Xây dựng; trân bảo quốc dân số 1 cho mọi tướng xây dựng.',
    },
    {
      nameVi: 'Thái Hồ Thạch',
      nameZh: '太湖石',
      rarity: 'thien',
      stat: 'construction',
      primaryBonusVi: 'Xây dựng +230 · Chế tác +110',
      effectVi: 'Tăng 10% chỉ số Xây dựng; rất hợp khi cần xây nhanh hoặc nâng cấp công trình lớn.',
    },
    {
      nameVi: 'Bàn Tính Ngọc / Thanh Minh Thượng Hà Đồ',
      nameZh: '清明上河图',
      rarity: 'thien',
      stat: 'construction',
      primaryBonusVi: 'Xây dựng +218 · Lý tài +135',
      effectVi: 'Tăng 10% Xây dựng, cực hợp nhân vật kiêm cả Xây dựng và Lý tài.',
    },
  ],
  farming: [
    {
      nameVi: 'Hiếu Đầu Kế',
      nameZh: '孝头髻',
      rarity: 'thien',
      stat: 'farming',
      primaryBonusVi: 'Nông mục +252 · Chế tác +108',
      effectVi: 'Tăng 10% chỉ số Nông mục; trân bảo phổ thông hàng đầu cho đội nông nghiệp.',
    },
    {
      nameVi: 'Kê Cang Bôi',
      nameZh: '鸡缸杯',
      rarity: 'hau',
      stat: 'farming',
      primaryBonusVi: 'Nông mục +196 · Lý tài +95',
      effectVi: 'Tăng chỉ số Nông mục mạnh, dễ kiếm và dễ nâng cấp lên cấp 50 nhất.',
    },
    {
      nameVi: 'Hồ Thần Thạch',
      nameZh: '湖神石',
      rarity: 'thien',
      stat: 'farming',
      primaryBonusVi: 'Nông mục +240 · Thám hiểm +112',
      effectVi: 'Tăng 10% Nông mục, lý tưởng cho nông mục kiêm thu hoạch tài nguyên lớn.',
    },
  ],
  crafting: [
    {
      nameVi: 'Phược Long Tác',
      nameZh: '缚龙索',
      rarity: 'thien',
      stat: 'crafting',
      primaryBonusVi: 'Chế tác +260 · Nông mục +108',
      effectVi: 'Tăng 10% chỉ số Chế tác; trân bảo mạnh nhất cho các xưởng chế tác tơ lụa, giấy, gốm.',
    },
    {
      nameVi: 'Trừng Nê Nghiên',
      nameZh: '澄泥砚',
      rarity: 'hau',
      stat: 'crafting',
      primaryBonusVi: 'Chế tác +204 · Xây dựng +90',
      effectVi: 'Tăng Chế tác ổn định, cực dễ nâng cấp cho toàn bộ nhân vật hạng Hầu/Khanh.',
    },
    {
      nameVi: 'Phượng Hoàng',
      nameZh: '凤凰',
      rarity: 'thien',
      stat: 'crafting',
      primaryBonusVi: 'Chế tác +245 · Lý tài +120',
      effectVi: 'Tăng 10% Chế tác, phù hợp các nhân vật vừa chế tác vừa gánh sản xuất đa năng.',
    },
  ],
  finance: [
    {
      nameVi: 'Thái Cực Đồ',
      nameZh: '太极图',
      rarity: 'thien',
      stat: 'finance',
      primaryBonusVi: 'Lý tài +258 · Chế tác +110',
      effectVi: 'Tăng 10% chỉ số Lý tài; lựa chọn hàng đầu để tối đa doanh thu Thương Trạm & cửa hiệu.',
    },
    {
      nameVi: 'Thanh Đồng Tước',
      nameZh: '青铜爵',
      rarity: 'hau',
      stat: 'finance',
      primaryBonusVi: 'Lý tài +198 · Thám hiểm +92',
      effectVi: 'Trân bảo hạng Hầu tăng Lý tài rất cao, dễ nâng cấp sớm cho đội cày đồng tiền Hàng Châu.',
    },
    {
      nameVi: 'Phụ Ất Quỹ',
      nameZh: '父乙簋',
      rarity: 'thien',
      stat: 'finance',
      primaryBonusVi: 'Lý tài +240 · Chế tác +115',
      effectVi: 'Tăng 10% chỉ số Lý tài, tối ưu lợi nhuận tại các cửa hiệu cấp 5 và Thương Trạm.',
    },
  ],
  adventure: [
    {
      nameVi: 'Phong Hỏa Luân',
      nameZh: '风火轮',
      rarity: 'thien',
      stat: 'adventure',
      primaryBonusVi: 'Thám hiểm +256 · Xây dựng +105',
      effectVi: 'Tăng 10% Thám hiểm, giúp tối ưu thể lực tối đa khi đi Dịch Trạm & Đào Hoa Thôn.',
    },
    {
      nameVi: 'Khiếu Thiên Khuyển',
      nameZh: '啸天犬',
      rarity: 'hau',
      stat: 'adventure',
      primaryBonusVi: 'Thám hiểm +195 · Nông mục +88',
      effectVi: 'Trân bảo hạng Hầu tăng Thám hiểm xuất sắc, cực dễ nâng lên cấp 50.',
    },
    {
      nameVi: 'Hồn Bất Tự (Đàn Tỳ Bà)',
      nameZh: '浑不似',
      rarity: 'thien',
      stat: 'adventure',
      primaryBonusVi: 'Thám hiểm +238 · Lý tài +110',
      effectVi: 'Tăng 10% chỉ số Thám hiểm, lý tưởng cho đội khai hoang mở đất vùng mới.',
    },
  ],
};

export function buildTreasureRecommendations(
  char: Pick<Character, 'nameVi' | 'primaryStat' | 'stats' | 'exclusiveTreasure'>
): TreasureRecommendation[] {
  const recs: TreasureRecommendation[] = [];

  // 1. Exclusive Treasure (sinh ra dành riêng cho nhân vật này) ALWAYS first!
  if (char.exclusiveTreasure) {
    const tr: WikiTreasure = char.exclusiveTreasure;
    const statParts: string[] = [];
    if (tr.stats50.construction) statParts.push(`Xây dựng +${tr.stats50.construction}`);
    if (tr.stats50.farming) statParts.push(`Nông mục +${tr.stats50.farming}`);
    if (tr.stats50.crafting) statParts.push(`Chế tác +${tr.stats50.crafting}`);
    if (tr.stats50.finance) statParts.push(`Lý tài +${tr.stats50.finance}`);
    if (tr.stats50.adventure) statParts.push(`Thám hiểm +${tr.stats50.adventure}`);

    recs.push({
      nameVi: getTreasureNameVi(tr.nameZh),
      nameZh: tr.nameZh,
      rarity: tr.rarity,
      isExclusive: true,
      primaryBonusVi: statParts.join(' · ') || 'Trân bảo chuyên thuộc cấp 50',
      effectVi: tr.exclusiveTalent40Vi || tr.talent40Vi,
      reasonVi: `Trân bảo chuyên thuộc sinh ra dành riêng cho ${char.nameVi} — kích hoạt đầy đủ thiên phú ẩn khi đạt cấp 40.`,
    });
  }

  // 2. Top 2 universal treasures matching the character's primary stat
  const pool = UNIVERSAL_TREASURES[char.primaryStat] ?? UNIVERSAL_TREASURES.finance;
  for (const spec of pool) {
    if (recs.some((r) => r.nameZh === spec.nameZh)) continue;
    recs.push({
      nameVi: spec.nameVi,
      nameZh: spec.nameZh,
      rarity: spec.rarity,
      isExclusive: false,
      primaryBonusVi: spec.primaryBonusVi,
      effectVi: spec.effectVi,
      reasonVi: char.exclusiveTreasure
        ? `Lựa chọn thay thế tối ưu khi chưa quay được trân bảo chuyên thuộc ${getTreasureNameVi(char.exclusiveTreasure.nameZh)}.`
        : `Phù hợp nhất với chỉ số chủ lực cao nhất của ${char.nameVi} (${char.stats[char.primaryStat]} điểm).`,
    });
    if (recs.length >= 3) break;
  }

  return recs;
}

export function translateBuildingUsageVi(usageZh: string, productVi: string, kind: string): string {
  if (usageZh) {
    const t = translateGameTextVi(usageZh);
    if (t && !/[\u4e00-\u9fff]/.test(t)) return t;
  }
  if (productVi) {
    return `Công trình sản xuất chính cung cấp ${productVi} cho toàn thành phố.`;
  }
  switch (kind) {
    case 'commercial':
      return 'Công trình thương nghiệp sinh đồng tiền và kích hoạt tổ hợp Thương Trạm.';
    case 'residential':
      return 'Công trình cư trú tăng giới hạn nhân khẩu và thu thuế đồng tiền định kỳ.';
    case 'entertainment':
      return 'Công trình giải trí tăng mạnh Phồn Vinh và Môi trường để nâng cấp Phủ.';
    case 'special':
      return 'Công trình kỳ quan / địa danh đặc thù gắn với bản sắc lịch sử vùng Giang Nam.';
    default:
      return 'Công trình chức năng trong Giang Nam Bách Cảnh Đồ.';
  }
}
