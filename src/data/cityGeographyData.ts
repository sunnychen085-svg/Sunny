import type { CityGeographyLore, CityId } from '../types';

/**
 * Rich Vietnamese Geography, History & Official Expedition Stories (驿站探险)
 * for all 8 Prefectures in Giang Nam Bách Cảnh Đồ (江南百景圖).
 */
export const CITY_GEOGRAPHY_LORE: Record<CityId, CityGeographyLore> = {
  yingtian: {
    cityId: 'yingtian',
    eraTitleVi: 'Cố Đô Lục Triều · Kinh Sư Khai Quốc Đại Minh',
    geographyVi:
      'Tọa lạc bên hạ lưu sông Trường Giang (nay là Nam Kinh), lưng tựa núi Chung Sơn (Tử Kim Sơn), mặt hướng sông Tần Hoài uốn lượn. Địa thế “hổ cứ long bàn” giúp Ứng Thiên trở thành trung tâm lương thảo, mộc liệu và hành chính vững chắc nhất vùng Giang Nam.',
    historyVi:
      'Năm 1368, Minh Thái Tổ Chu Nguyên Chương định đô tại Ứng Thiên Phủ, xây dựng thành quách đồ sộ, lập chùa Đại Báo Ân và mở mang phố thị dọc bờ Tần Hoài. Trong game, sau một trận đại hỏa hoạn thiêu rụi bức họa Giang Nam Bách Cảnh Đồ, Văn Trưng Minh nhận lệnh làm Tri Phủ đầu tiên tái thiết Ứng Thiên từ đống tro tàn.',
    unlockRequirementVi: 'Thành phố khởi đầu mặc định khi bước vào trò chơi.',
    signatureMechanicVi:
      'Hội tụ đầy đủ công trình nền tảng (Ruộng lúa, Xưởng cưa, Xưởng giấy, Tiệm may), khu Phủ Đệ tự trang trí và bến thuyền vận chuyển tài nguyên nuôi các thành sau.',
    landmarksVi: [
      'Lưu Ly Bảo Tháp (Chùa Đại Báo Ân)',
      'Sông Tần Hoài & Phu Tử Miếu',
      'Minh Cố Cung & Thư Viện Ứng Thiên',
      'Kê Minh Sơn (Liên thông đài Quan Tinh)',
    ],
    expeditions: [
      {
        titleVi: 'Chương 1: Tần Hoài Hà Bạn',
        titleZh: '秦淮河畔',
        protagonistsVi: 'Văn Trưng Minh · Ngô Lê · Lý Bạch',
        summaryVi:
          'Văn Trưng Minh lần đầu rời thành ra bờ sông Tần Hoài thu thập vật liệu tái thiết, chứng kiến cảnh nhân sinh bận rộn và giúp người dân tìm lại ký ức phố cổ sau biến cố.',
        keyItemsVi: ['Gỗ cổ thụ', 'Hoa mẫu đơn', 'Cỏ dại', 'Hương liệu'],
      },
      {
        titleVi: 'Chương 2: Ứng Thiên Thành Giao',
        titleZh: '应天城郊',
        protagonistsVi: 'Đường Bá Hổ · Thu Hương · Nghiêm Đại Nhân',
        summaryVi:
          'Hành trình khám phá vùng ngoại ô núi rừng thanh u, giải mã câu chuyện tình duyên kỳ ngộ của Đường Bá Hổ và thu thập dược liệu, khoáng thạch quý hiếm.',
        keyItemsVi: ['Thảo dược', 'Cánh hoa đào', 'Quả thông', 'Ngó sen (莲藕)'],
      },
      {
        titleVi: 'Chương 3: Lệ Nương Phủ',
        titleZh: '丽娘府宅',
        protagonistsVi: 'Đỗ Lệ Nương · Liễu Mộng Mai · Thang Hiển Tổ',
        summaryVi:
          'Lấy cảm hứng từ vở hí kịch “Mẫu Đơn Đình”, người chơi bước vào khu vườn phủ đệ u tịch, lần theo giấc mộng hoa mẫu đơn để nối lại nhân duyên sinh tử giữa Lệ Nương và Liễu Mộng Mai.',
        keyItemsVi: ['Hoa mẫu đơn', 'Tơ lụa cổ', 'Chìa khóa đồng', 'Ngọc bội'],
      },
    ],
  },
  suzhou: {
    cityId: 'suzhou',
    eraTitleVi: 'Cô Tô Thủy Hương · Đệ Nhất Tơ Lụa & Viên Lâm',
    geographyVi:
      'Nằm giữa đồng bằng Thái Hồ trù phú với mạng lưới kênh rạch chằng chịt, cầu đá cong soi bóng nước và những khu vườn cổ điển tinh xảo. Đất đai màu mỡ quanh Thái Hồ cực kỳ thích hợp trồng dâu nuôi tằm và xây dựng viên lâm.',
    historyVi:
      'Tô Châu thời Minh là trung tâm nghệ thuật và thủ công mỹ nghệ số một thiên hạ, nơi sản sinh Ngô Môn Họa Phái (Thẩm Chu, Văn Trưng Minh, Đường Bá Hổ, Cừu Anh) và Giang Nam Tứ Đại Tài Tử. Lụa thêu Tô Châu (Tô Tú) nổi tiếng khắp bốn bể.',
    unlockRequirementVi:
      'Hoàn thành chương thám hiểm Dịch Trạm tại Ứng Thiên Phủ và sửa chữa bến thuyền đi Tô Châu.',
    signatureMechanicVi:
      'Chuỗi công nghiệp Tơ Tằm → Lụa → Tranh Thêu (nguồn cung vàng cho Đặc Sản Thương Trạm Hàng Châu), cùng hệ thống Tượng Điêu Khắc Cổ (Thần Tượng buff sản lượng diện rộng).',
    landmarksVi: [
      'Đông Viên & Viên Lâm Cô Tô',
      'Hổ Khâu Kiếm Trì',
      'Thất Lý Sơn Đường',
      'Đào Hoa Ổ (Cố cư Đường Bá Hổ)',
    ],
    expeditions: [
      {
        titleVi: 'Chương 1: Dịch Trạm Quán Oa',
        titleZh: '阊门',
        protagonistsVi: 'Văn Trưng Minh · Đường Bá Hổ · Chúc Chi Sơn',
        summaryVi:
          'Đặt chân tới Xương Môn sầm uất nhất Cô Tô, dọn dẹp đường thủy bị tắc nghẽn và kết nối lại xưởng tơ lụa với giới thương nhân bản địa.',
        keyItemsVi: ['Lá dâu', 'Kén tằm', 'Ngó sen (莲藕)', 'Hoa sen'],
      },
      {
        titleVi: 'Chương 2: Thất Lý Sơn Đường',
        titleZh: '七狸山塘',
        protagonistsVi: 'Ngô Lê · Văn Hán Nho · Thẩm Chu',
        summaryVi:
          'Truy tìm truyền thuyết 7 bức tượng Ly Miêu hộ vệ phố cổ Sơn Đường, khám phá câu chuyện cảm động của người thợ thủ công và mở khóa kho báu ven kênh.',
        keyItemsVi: ['Đá vụn', 'Đèn hoa đăng', 'Cẩm tú cầu trắng', 'Vỏ sò'],
      },
      {
        titleVi: 'Chương 3: Hổ Khâu & Đào Hoa Ổ',
        titleZh: '虎丘 · 桃花坞',
        protagonistsVi: 'Đường Bá Hổ · Lâm Nô Nhi · Thang Hiển Tổ',
        summaryVi:
          'Lên núi Hổ Khâu thưởng trà ngắm tháp nghiêng, rồi ghé Đào Hoa Ổ lắng nghe câu chuyện “Đào Hoa Am Ca” phóng khoáng của Đường Dần giữa rừng đào rực nở.',
        keyItemsVi: ['Hoa đào', 'Rượu đào hoa', 'Giấy Tuyên', 'Măng tre'],
      },
    ],
  },
  hangzhou: {
    cityId: 'hangzhou',
    eraTitleVi: 'Thiên Đường Hạ Giới · Thủ Phủ Thương Trạm Tây Hồ',
    geographyVi:
      'Ôm trọn hồ Tây Hồ thơ mộng với Tô Đê, Bạch Đê, Đoạn Kiều và núi Cô Sơn xanh ngát, thông ra vịnh Tiền Đường. Khí hậu ôn hòa giúp trà Long Tỉnh và nghề làm quạt, làm ô giấy dầu phát triển rực rỡ.',
    historyVi:
      'Từng là kinh đô Lâm An phồn hoa bậc nhất đời Nam Tống, sang thời Minh vẫn giữ danh xưng “Thượng hữu thiên đường, hạ hữu Tô Hàng”. Nơi đây lưu dấu công tích trị thủy của Tô Đông Pha, Bạch Cư Dị và truyền thuyết bất hủ Bạch Xà Truyện bên cầu Đoạn Kiều.',
    unlockRequirementVi:
      'Đạt cấp Tri Phủ 27 và hoàn thành nhiệm vụ sửa cầu/bến thuyền từ Tô Châu sang Hàng Châu.',
    signatureMechanicVi:
      'Hệ thống 5 loại Thương Trạm (Kiến Tài, Tiện Dân, Đặc Sản, Văn Hóa, Phổ Thông) dọc bờ kênh Tây Hồ — cỗ máy in đồng tiền mạnh nhất toàn game, cùng công trình Kỳ Quan Tây Hồ (Lôi Phong Tháp, Tam Đàm Ấn Nguyệt…).',
    landmarksVi: [
      'Đoạn Kiều Tàn Tuyết & Bạch Đê',
      'Tháp Lôi Phong',
      'Khu Phố Thương Trạm Tây Hồ',
      'Vườn Trà Long Tỉnh & Xưởng Quạt Hàng Châu',
    ],
    expeditions: [
      {
        titleVi: 'Chương 1: Tiền Đường Môn',
        titleZh: '钱塘门',
        protagonistsVi: 'Bạch Tố Trinh · Tiểu Thanh · Hứa Tuyên',
        summaryVi:
          'Mở màn câu chuyện giữa màn mưa bụi Tây Hồ: chiếc ô giấy dầu trao tay bên cầu Đoạn Kiều khởi đầu mối duyên Bạch Xà và hành trình mở y quán cứu người.',
        keyItemsVi: ['Ô giấy dầu', 'Hoa sen', 'Ngó sen (莲藕)', 'Thảo dược'],
      },
      {
        titleVi: 'Chương 2: Lôi Phong Tháp · Cựu Sự Tây Hồ',
        titleZh: '旧事白蛇 · 雷峰塔',
        protagonistsVi: 'Tô Thức · Bạch Cư Dị · Bạch Tố Trinh',
        summaryVi:
          'Lần theo dấu tích tu sửa Bạch Đê – Tô Đê và giải nút thắt câu chuyện Bạch Tố Trinh – Hứa Tuyên dưới chân tháp Lôi Phong lúc hoàng hôn.',
        keyItemsVi: ['Trà Long Tỉnh', 'Đài sen', 'Hạt sen', 'Ngọc trai'],
      },
    ],
  },
  songjiang: {
    cityId: 'songjiang',
    eraTitleVi: 'Hải Cảng Hoa Đình · Đế Chế Bông Vải & Phòng Tuyến Kháng Oa',
    geographyVi:
      'Vùng cửa biển phù sa màu mỡ (tiền thân của Thượng Hải ngày nay), tiếp giáp Đông Hải với bãi bồi rộng lớn để làm ruộng muối biển và trồng giống bông Hắc Hạch quý hiếm.',
    historyVi:
      'Thời Minh, Tùng Giang nổi tiếng câu “Y bị thiên hạ” nhờ kỹ thuật dệt bông vượt trội của Hoàng Đạo Bà, đồng thời là nơi hội tụ danh sĩ Đổng Kỳ Xương, nhà khoa học Từ Quang Khải và tiền tuyến chống giặc Oa khấu oanh liệt của danh tướng Thích Kế Quang.',
    unlockRequirementVi:
      'Đạt cấp Tri Phủ 37 và hoàn thành chuỗi nhiệm vụ tại Hàng Châu Phủ.',
    signatureMechanicVi:
      'Cơ chế Diêm Dẫn (Ruộng Muối + Thương Nhân Muối đổi năng suất lấy tốc độ), Bông Hắc Hạch → Vải Tiêu Bố, Khai hoang Cua đồng và sự kiện bảo vệ Xuyên Sa Bảo đánh đuổi Oa khấu.',
    landmarksVi: [
      'Dự Viên & Thành Hoàng Miếu Tùng Giang',
      'Xuyên Sa Bảo (Pháo đài kháng Oa)',
      'Bãi Ruộng Muối Đông Hải',
      'Xưởng Dệt Tiêu Bố Hoàng Đạo Bà',
    ],
    expeditions: [
      {
        titleVi: 'Chương 1: Hoa Đình Huyện',
        titleZh: '华亭重重',
        protagonistsVi: 'Hoàng Đạo Bà · Đổng Kỳ Xương · Từ Quang Khải',
        summaryVi:
          'Cùng Hoàng Đạo Bà khôi phục khung cửi dệt vải Tiêu Bố trứ danh, khảo sát đồng bông Hắc Hạch và gặp gỡ các bậc danh sĩ vùng Hoa Đình.',
        keyItemsVi: ['Bông Hắc Hạch', 'Muối biển', 'Vỏ sò', 'Cua đỏ'],
      },
      {
        titleVi: 'Chương 2: Phòng Tuyến Xuyên Sa',
        titleZh: '川沙御倭',
        protagonistsVi: 'Thích Kế Quang · Vương Như Nhất · Kiều Khê Ngọ',
        summaryVi:
          'Xây đắp thành lũy Xuyên Sa Bảo ven biển, vận chuyển lương thảo binh khí và hiệp lực cùng dân binh đánh tan các đợt tập kích của Oa khấu.',
        keyItemsVi: ['Binh khí', 'Đá khối', 'Quặng sắt', 'Hải đồ Vọng Hải Triều'],
      },
    ],
  },
  huizhou: {
    cityId: 'huizhou',
    eraTitleVi: 'Sơn Thủy Huy Châu · Gia Tộc Huy Thương & Văn Phòng Tứ Bảo',
    geographyVi:
      'Bao bọc bởi trùng điệp dãy Hoàng Sơn, Bạch Nhạc Sơn và dòng sông Tân An trong vắt. Rừng tre, rừng sơn ta, mỏ đá Thiệp Thạch và nguồn thông già tạo nên thánh địa sản xuất Văn Phòng Tứ Bảo.',
    historyVi:
      'Nổi danh với bốn đại gia tộc Huy Thương giàu có khuynh đảo thương trường triều Minh – Thanh, cùng bốn báu vật thư phòng: Mực Huy, Giấy Trừng, Nghiên Thiệp và Bút Uông. Kiến trúc tường đầu ngựa trắng ngói đen trở thành biểu tượng bất hủ.',
    unlockRequirementVi:
      'Đạt cấp Tri Phủ 47 và mở thông thương từ Tùng Giang Phủ.',
    signatureMechanicVi:
      'Hệ thống Gia Tộc Huy Thương (thu thập 100 điểm độc quyền tài nguyên để mở khóa cửa hàng đặc thù & Nghị Sự Đường), sản xuất Mực Huy – Giấy Trừng – Đồ Điêu Khắc (Thạch điêu, Mộc điêu, Trúc điêu, Chuyên điêu).',
    landmarksVi: [
      'Nghị Sự Đường & Từ Đường Gia Tộc',
      'Bát Cước Bài Lâu Huy Châu',
      'Xưởng Mực Huy & Xưởng Giấy Trừng',
      'Cổ Đạo Huy Thương vượt núi',
    ],
    expeditions: [
      {
        titleVi: 'Chương 1: Huy Sơn Cổ Đạo',
        titleZh: '徽商故道',
        protagonistsVi: 'Trình Đại Vị · Tống Ứng Tinh · Vương Trinh',
        summaryVi:
          'Vượt dốc núi đá xanh tìm lại sổ sách thương đoàn bị thất lạc, chứng kiến tinh thần trọng chữ tín “Huy Lạc Đà” của các thế hệ thương nhân Huy Châu.',
        keyItemsVi: ['Mực Huy', 'Sơn ta', 'Đá Thiệp', 'Lá trà núi'],
      },
    ],
  },
  yangzhou: {
    cityId: 'yangzhou',
    eraTitleVi: 'Kinh Hàng Đại Vận Hà · Đô Hội Tào Vận & Ngọc Điêu',
    geographyVi:
      'Nằm ngay giao điểm chiến lược giữa sông Trường Giang và Kinh Hàng Đại Vận Hà, sở hữu hồ Sấu Tây Hồ thanh nhã cùng hệ thống bến cảng tào vận tấp nập thuyền buôn Bắc – Nam.',
    historyVi:
      'Từ câu thơ “Yên hoa tam nguyệt hạ Dương Châu” của Lý Bạch, Dương Châu trải qua Đường – Tống – Minh luôn là trung tâm muối mậu dịch, nghệ thuật điêu khắc ngọc và văn chương phóng khoáng bậc nhất Giang Hoài.',
    unlockRequirementVi:
      'Hoàn thành mốc phát triển tại Huy Châu Phủ và mở bến Tào Vận trên Đại Vận Hà.',
    signatureMechanicVi:
      'Hệ thống Tào Vận Đại Vận Hà (điều thuyền dọc kênh đào giao thương lấy Liên Phiếu, mở khóa sự kiện dọc đường sông), nghề điêu khắc Ngọc Thạch và Quán Phấn Hương.',
    landmarksVi: [
      'Bến Tào Vận Thương Hội',
      'Cầu Ngũ Đình & Sấu Tây Hồ',
      'Xưởng Ngọc Khí Dương Châu',
      'Đại Minh Tự',
    ],
    expeditions: [
      {
        titleVi: 'Chương 1: Tào Vận Kỳ Án',
        titleZh: '漕运奇案',
        protagonistsVi: 'Bao Chửng · Triển Chiêu · Công Tôn Sách · Địch Nhân Kiệt',
        summaryVi:
          'Điều tra những chuyến thuyền lương bí ẩn trên Đại Vận Hà, vạch trần âm mưu đầu cơ muối và khôi phục tuyến giao thông huyết mạch nối liền Nam Bắc.',
        keyItemsVi: ['Liên Phiếu', 'Ngọc thạch', 'Muối tinh', 'Hương liệu'],
      },
    ],
  },
  shaoxing: {
    cityId: 'shaoxing',
    eraTitleVi: 'Cố Đô Việt Quốc · Lan Đình Thư Pháp & Hương Rượu Hoàng Tửu',
    geographyVi:
      'Vùng sông nước Giám Hồ – Cối Kê với những con thuyền ô bồng (thuyền mui đen) lướt qua cầu đá cổ. Nguồn nước Giám Hồ trong ngọt tạo nên bí quyết ủ rượu Hoàng Tửu ngàn năm không đâu sánh kịp.',
    historyVi:
      'Cái nôi của văn hóa Ngô Việt: nơi Vương Hy Chi viết thiên hạ đệ nhất hành thư “Lan Đình Tập Tự”, nơi lưu truyền chuyện tình bất diệt Lương Sơn Bá – Chúc Anh Đài, Lục Du – Đường Uyển, và gốm thanh từ Việt Diêu nổi tiếng.',
    unlockRequirementVi:
      'Đạt tiến độ quy định tại Dương Châu Phủ và mở tuyến đường thủy xuống Việt Châu.',
    signatureMechanicVi:
      'Hệ thống Thương Hành Thiệu Hưng (bổ sung hàng hóa theo đơn lớn), Tửu Phường Hổ Phách ủ nhiều dòng Hoàng Tửu (Bạch Giao, Nguyên Hồng, Gia Phạn, Thiện Nhưỡng), gốm Việt Từ và nuôi trai lấy Ngọc Trai.',
    landmarksVi: [
      'Lan Đình & Khúc Thủy Lưu Thương',
      'Tửu Phường Hổ Phách Giám Hồ',
      'Thiệu Hưng Thương Hành',
      'Thẩm Viên & Cầu Bát Tự',
    ],
    expeditions: [
      {
        titleVi: 'Chương 1: Lan Đình Nhã Tập & Giai Thoại Việt Châu',
        titleZh: '兰亭雅集 · 越州旧梦',
        protagonistsVi: 'Vương Hy Chi · Vệ Thước · Lương Sơn Bá · Chúc Anh Đài',
        summaryVi:
          'Dạo thuyền ô bồng qua cầu Bát Tự, tìm lại mảnh giấy Lan Đình thất lạc và lắng nghe những khúc ca giao duyên vang vọng giữa hương rượu Hoàng Tửu chín ngấu.',
        keyItemsVi: ['Rượu Gia Phạn', 'Gốm Việt Từ', 'Ngọc trai trắng', 'Men rượu'],
      },
    ],
  },
  ningbo: {
    cityId: 'ningbo',
    eraTitleVi: 'Minh Châu Hải Cảng · Thiên Nhất Các & Truyền Thuyết Đông Hải',
    geographyVi:
      'Đô thị cảng biển cửa ngõ ra biển Đông, nối liền dòng Tam Giang với hải trình thương thuyền viễn dương. Giàu tài nguyên thủy sản biển, vỏ Hải Nguyệt khảm xà cừ và rừng gỗ đóng tàu.',
    historyVi:
      'Ninh Ba (xưa gọi Minh Châu) là thương cảng quốc tế trọng yếu của Con đường Tơ lụa trên biển, nổi tiếng với Thiên Nhất Các — thư viện tư nhân cổ nhất còn tồn tại ở Trung Hoa do Phạm Khâm xây dựng đời Minh.',
    unlockRequirementVi:
      'Mở khóa sau khi phát triển Thiệu Hưng Phủ và hoàn thành nhiệm vụ đóng thương thuyền ra Đông Hải.',
    signatureMechanicVi:
      'Hệ thống Thương Thuyền Hải Ngoại (nhận đơn hàng giao thương biển lấy đạo cụ hiếm), Ao Hải Nguyệt thu vỏ xà cừ khảm trân phẩm, cùng chuỗi sự kiện Long Tộc Đông Hải.',
    landmarksVi: [
      'Thiên Nhất Các Tàng Thư Lâu',
      'Bến Thương Thuyền Đông Hải',
      'Ao Nuôi Hải Nguyệt Xà Cừ',
      'Tháp Thiên Phong Minh Châu',
    ],
    expeditions: [
      {
        titleVi: 'Chương 1: Hải Triều Đông Hải & Thiên Nhất Các',
        titleZh: '东海望潮 · 天一藏书',
        protagonistsVi: 'Phạm Khâm · Long Mẫu · Long Tịch · Trịnh Hòa',
        summaryVi:
          'Hộ tống cổ thư quý hiếm về tàng trữ tại Thiên Nhất Các, đồng thời vẽ nên bức hải đồ “Vọng Hải Triều” kết nối thương thuyền với vùng biển phương Đông.',
        keyItemsVi: ['Vỏ Hải Nguyệt', 'Hải đồ Vọng Hải Triều', 'Nguyên liệu khảm xà cừ', 'Sách cổ'],
      },
    ],
  },
};
