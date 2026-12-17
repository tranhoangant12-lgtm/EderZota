/**
 * EderZota — Built-in Exam Dataset & Storage Keys
 * Includes:
 * 1. Đề Trắc Nghiệm Vẽ Kỹ Thuật — Mã đề 135 (15 câu, đầy đủ đáp án & giải chi tiết)
 * 2. Đề Luyện Tập Tổng Hợp (Mẫu chưa có đáp án — dùng thử tính năng Gemini AI tự giải)
 */

window.EDERZOTA_STORAGE_KEYS = {
  EXAMS: 'ederzota_exams_v4',
  HISTORY: 'ederzota_history_v2',
  ADMIN_PIN: 'ederzota_admin_pin_v2',
  GEMINI_KEY: 'ederzota_gemini_api_key',
  GROQ_KEY: 'ederzota_groq_api_key',
  OPENROUTER_KEY: 'ederzota_openrouter_api_key',
  GEMINI_MODEL: 'ederzota_gemini_model'
};

window.EDERZOTA_DEFAULT_EXAMS = [
  {
    id: 'vl-conhiet',
    title: 'Đề Ôn Tập Vật Lý — Cơ Nhiệt',
    code: 'CN-24',
    badgeCode: 'Cơ Nhiệt · 5 Chương',
    subject: 'Vật Lý Đại Cương',
    durationMinutes: 30,
    description:
      'Bộ đề trắc nghiệm môn Vật Lý — phần Cơ Nhiệt (Bộ môn Vật Lý) gồm 24 câu hỏi chọn lọc qua 5 chương: Động học, Động lực học chất điểm, Vật rắn, Nguyên lý I & II Nhiệt động học. Đã giải chi tiết toàn bộ đáp án để ôn tập nhanh trên cả PC và điện thoại.',
    questions: [
      /* ==================== CHƯƠNG I: ĐỘNG HỌC CHẤT ĐIỂM ==================== */
      {
        id: 'cn-1',
        label: 'Câu 1',
        shortNum: '1',
        chapter: 'Chương I: Động học chất điểm',
        text: 'Động học nghiên cứu về:',
        options: [
          { key: 'A', text: 'Các trạng thái đứng yên và điều kiện cân bằng của vật.' },
          { key: 'B', text: 'Chuyển động của vật, có xét đến nguyên nhân gây ra chuyển động.' },
          { key: 'C', text: 'Chuyển động của vật, không xét đến nguyên nhân gây ra chuyển động.' },
          { key: 'D', text: 'Chuyển động của vật trong mối quan hệ với vật khác.' }
        ],
        answer: 'C',
        standard: 'Chương I · Động học chất điểm',
        explanation:
          'Động học nghiên cứu các đặc trưng hình học của chuyển động (quỹ đạo, tọa độ, vận tốc, gia tốc...) mà không xét đến nguyên nhân (lực, khối lượng) gây ra chuyển động. Phần xét nguyên nhân gây ra chuyển động thuộc Động lực học.'
      },
      {
        id: 'cn-2',
        label: 'Câu 2',
        shortNum: '2',
        chapter: 'Chương I: Động học chất điểm',
        text: 'Để mô tả chuyển động của chất điểm thì:',
        options: [
          { key: 'A', text: 'Phương trình chuyển động cho ta biết dạng đường đi.' },
          { key: 'B', text: 'Phương trình chuyển động xác định vận tốc tại thời điểm bất kỳ.' },
          { key: 'C', text: 'Phương trình chuyển động xác định gia tốc tại thời điểm bất kỳ.' },
          { key: 'D', text: 'Phương trình chuyển động xác định tọa độ tại thời điểm bất kỳ.' }
        ],
        answer: 'D',
        standard: 'Chương I · Phương trình chuyển động',
        explanation:
          'Phương trình chuyển động vec(r) = vec(r)(t) (hay các tọa độ x(t), y(t), z(t)) cho phép xác định vị trí/tọa độ của chất điểm tại mọi thời điểm t bất kỳ. Dạng đường đi được biểu diễn bởi phương trình quỹ đạo (khử t).'
      },
      {
        id: 'cn-3',
        label: 'Câu 3',
        shortNum: '3',
        chapter: 'Chương I: Động học chất điểm',
        text: 'Chọn đáp án đúng chỉ tốc độ tức thời:',
        options: [
          { key: 'A', text: 'Quả bóng tenis chạm sân với tốc độ 120 km/h.' },
          { key: 'B', text: 'Ôtô chạy từ A đến B với tốc độ 40 km/h.' },
          { key: 'C', text: 'Vận động viên điền kinh chạy trong 20 phút với tốc độ 18 km/h thì đến đích.' },
          { key: 'D', text: 'Con sâu bò trên lá cây với tốc độ 20 cm/phút.' }
        ],
        answer: 'A',
        standard: 'Chương I · Tốc độ tức thời',
        explanation:
          'Tốc độ tức thời là tốc độ tại một thời điểm (hoặc vị trí) xác định. "Quả bóng tennis chạm sân với tốc độ 120 km/h" mô tả tốc độ ngay tại thời điểm chạm sân. Các phương án B, C, D đều chỉ tốc độ trung bình trên cả quãng đường hoặc khoảng thời gian.'
      },
      {
        id: 'cn-4',
        label: 'Câu 4',
        shortNum: '4',
        chapter: 'Chương I: Động học chất điểm',
        text: 'Vectơ gia tốc là đại lượng đặc trưng cho:',
        options: [
          { key: 'A', text: 'Sự nhanh chậm của chuyển động.' },
          { key: 'B', text: 'Sự biến đổi của vectơ vận tốc theo thời gian.' },
          { key: 'C', text: 'Sự biến đổi của trị số vận tốc (tốc độ) theo thời gian.' },
          { key: 'D', text: 'Sự đổi hướng của chuyển động.' }
        ],
        answer: 'B',
        standard: 'Chương I · Định nghĩa gia tốc',
        explanation:
          'Theo định nghĩa vec(a) = dvec(v)/dt, vectơ gia tốc đặc trưng cho sự biến đổi của vectơ vận tốc (cả về độ lớn lẫn phương, chiều) theo thời gian.'
      },
      {
        id: 'cn-5',
        label: 'Câu 5',
        shortNum: '5',
        chapter: 'Chương I: Động học chất điểm',
        text: 'Một chất điểm chuyển động có phương trình: vec(r)(t) = (10 + 50t)vec(i) + (40 − 5t^2)vec(j). Vectơ gia tốc vec(a) có đặc điểm là:',
        options: [
          { key: 'A', text: 'vec(a) ↑↑ vec(Ox)' },
          { key: 'B', text: 'vec(a) ↑↓ vec(Ox)' },
          { key: 'C', text: 'vec(a) ↑↑ vec(Oy)' },
          { key: 'D', text: 'vec(a) ↑↓ vec(Oy)' }
        ],
        answer: 'D',
        standard: 'Chương I · Đạo hàm phương trình chuyển động',
        explanation:
          'Lấy đạo hàm bậc nhất theo thời gian t ta được vận tốc: vec(v)(t) = dvec(r)/dt = 50vec(i) − 10tvec(j). Lấy đạo hàm bậc hai ta được gia tốc: vec(a)(t) = dvec(v)/dt = −10vec(j). Vì a_x = 0 và a_y = −10 < 0 nên vec(a) cùng phương, ngược chiều với trục vec(Oy), tức vec(a) ↑↓ vec(Oy).'
      },
      {
        id: 'cn-6',
        label: 'Câu 6',
        shortNum: '6',
        chapter: 'Chương I: Động học chất điểm',
        text: 'Chọn đáp án đúng:',
        options: [
          { key: 'A', text: 'Gia tốc pháp tuyến là đại lượng đặc trưng cho sự biến đổi về phương của vectơ vận tốc.' },
          { key: 'B', text: 'Gia tốc pháp tuyến là đại lượng đặc trưng cho sự biến đổi về độ lớn của vectơ vận tốc.' },
          { key: 'C', text: 'Gia tốc pháp tuyến là đại lượng đặc trưng cho sự biến đổi về phương của pháp tuyến quỹ đạo.' },
          { key: 'D', text: 'Gia tốc pháp tuyến là đại lượng đặc trưng cho sự nhanh hay chậm của chuyển động.' }
        ],
        answer: 'A',
        standard: 'Chương I · Gia tốc tiếp tuyến & pháp tuyến',
        explanation:
          'Trong chuyển động cong, gia tốc toàn phần gồm 2 thành phần vec(a) = vec(a)_t + vec(a)_n: gia tốc tiếp tuyến vec(a)_t đặc trưng cho sự biến đổi độ lớn vận tốc (nhanh hay chậm), còn gia tốc pháp tuyến vec(a)_n đặc trưng cho sự biến đổi về phương của vectơ vận tốc.'
      },

      /* ==================== CHƯƠNG II: ĐỘNG LỰC HỌC CHẤT ĐIỂM ==================== */
      {
        id: 'cn-33',
        label: 'Câu 33',
        shortNum: '33',
        chapter: 'Chương II: Động lực học chất điểm',
        text: 'Động lực học là lĩnh vực nghiên cứu về:',
        options: [
          { key: 'A', text: 'Các trạng thái đứng yên và điều kiện cân bằng của vật.' },
          { key: 'B', text: 'Chuyển động của vật, có xét nguyên nhân gây ra chuyển động.' },
          { key: 'C', text: 'Chuyển động của vật, không xét nguyên nhân gây ra chuyển động.' },
          { key: 'D', text: 'Chuyển động của vật trong mối quan hệ với vật khác.' }
        ],
        answer: 'B',
        standard: 'Chương II · Động lực học',
        explanation:
          'Động lực học nghiên cứu chuyển động của vật có xét đến nguyên nhân gây ra sự biến đổi trạng thái chuyển động (các lực tương tác và khối lượng quán tính của vật).'
      },
      {
        id: 'cn-34',
        label: 'Câu 34',
        shortNum: '34',
        chapter: 'Chương II: Động lực học chất điểm',
        text: 'Một vật đang chuyển động, nếu mọi lực tác dụng lên nó biến mất, nó sẽ:',
        options: [
          { key: 'A', text: 'Dừng lại.' },
          { key: 'B', text: 'Chuyển động chậm dần rồi thẳng đều.' },
          { key: 'C', text: 'Chuyển động chậm dần rồi dừng hẳn.' },
          { key: 'D', text: 'Chuyển động thẳng đều.' }
        ],
        answer: 'D',
        standard: 'Chương II · Định luật I Newton',
        explanation:
          'Theo Định luật I Newton (Định luật quán tính): Nếu không có lực tác dụng lên vật hoặc hợp lực bằng 0, vật đang đứng yên sẽ tiếp tục đứng yên, còn vật đang chuyển động sẽ tiếp tục chuyển động thẳng đều.'
      },
      {
        id: 'cn-35',
        label: 'Câu 35',
        shortNum: '35',
        chapter: 'Chương II: Động lực học chất điểm',
        text: 'Nếu vật đang chuyển động có gia tốc mà trị số hợp lực tác dụng lên nó giảm, gia tốc của vật sẽ:',
        options: [
          { key: 'A', text: 'Tăng.' },
          { key: 'B', text: 'Giảm.' },
          { key: 'C', text: 'Không đổi.' },
          { key: 'D', text: 'Triệt tiêu.' }
        ],
        answer: 'B',
        standard: 'Chương II · Định luật II Newton',
        explanation:
          'Theo Định luật II Newton: a = F/m. Với vật có khối lượng m không đổi, độ lớn gia tốc a tỉ lệ thuận với trị số hợp lực F. Do đó khi hợp lực giảm (chưa bằng 0) thì gia tốc của vật sẽ giảm.'
      },
      {
        id: 'cn-36',
        label: 'Câu 36',
        shortNum: '36',
        chapter: 'Chương II: Động lực học chất điểm',
        text: 'Hai lực trực đối KHÔNG có đặc điểm nào sau đây?',
        options: [
          { key: 'A', text: 'Cùng bản chất.' },
          { key: 'B', text: 'Cùng điểm đặt.' },
          { key: 'C', text: 'Xuất hiện và biến mất đồng thời.' },
          { key: 'D', text: 'Cùng phương, ngược chiều.' }
        ],
        answer: 'B',
        standard: 'Chương II · Định luật III Newton',
        explanation:
          'Cặp lực và phản lực (hai lực trực đối) theo Định luật III Newton luôn cùng bản chất, cùng phương, ngược chiều, cùng độ lớn, xuất hiện và mất đi đồng thời nhưng đặt vào hai vật tương tác khác nhau (không cùng điểm đặt, nên không tự cân bằng nhau).'
      },
      {
        id: 'cn-37',
        label: 'Câu 37',
        shortNum: '37',
        chapter: 'Chương II: Động lực học chất điểm',
        text: 'Khi đứng trên mặt đất, Trái đất hút bạn xuống một lực vec(P) đặt tại trọng tâm cơ thể bạn. Hỏi phản lực vec(P\') theo định luật III Newton đặt ở đâu?',
        options: [
          { key: 'A', text: 'Mặt đất.' },
          { key: 'B', text: 'Bàn chân.' },
          { key: 'C', text: 'Tâm trái đất.' },
          { key: 'D', text: 'Trọng tâm cơ thể.' }
        ],
        answer: 'C',
        standard: 'Chương II · Định luật III Newton & Hấp dẫn',
        explanation:
          'Lực hấp dẫn vec(P) là lực do Trái Đất hút cơ thể bạn (đặt tại trọng tâm cơ thể bạn). Theo Định luật III Newton, phản lực vec(P\') là lực hấp dẫn do cơ thể bạn hút ngược lại Trái Đất nên có điểm đặt tại tâm Trái Đất.'
      },
      {
        id: 'cn-38',
        label: 'Câu 38',
        shortNum: '38',
        chapter: 'Chương II: Động lực học chất điểm',
        text: 'Lực ma sát trượt KHÔNG có đặc điểm nào sau đây?',
        options: [
          { key: 'A', text: 'Xuất hiện khi vật này trượt trên bề mặt vật khác.' },
          { key: 'B', text: 'Ngược chiều chuyển động của vật.' },
          { key: 'C', text: 'Độ lớn tỉ lệ với phản lực vuông góc tác dụng lên vật.' },
          { key: 'D', text: 'Cân bằng với thành phần tiếp tuyến của ngoại lực tác dụng lên vật.' }
        ],
        answer: 'D',
        standard: 'Chương II · Lực ma sát trượt',
        explanation:
          'Lực ma sát trượt có độ lớn F_mst = μ_t·N (tỉ lệ với áp lực/phản lực pháp tuyến N), xuất hiện khi vật trượt trên bề mặt vật khác và ngược chiều chuyển động trượt tương đối. Đặc điểm "cân bằng với thành phần tiếp tuyến của ngoại lực" là của lực ma sát nghỉ.'
      },
      {
        id: 'cn-39',
        label: 'Câu 39',
        shortNum: '39',
        chapter: 'Chương II: Động lực học chất điểm',
        text: 'Trọng lực KHÔNG có đặc điểm nào sau đây?',
        options: [
          { key: 'A', text: 'Trọng lực được đặt ở trọng tâm của vật.' },
          { key: 'B', text: 'Trọng lực luôn có phương thẳng đứng, chiều hướng xuống.' },
          { key: 'C', text: 'Trọng lực của vật không thay đổi khi đặt tại những điểm có vĩ độ khác nhau.' },
          { key: 'D', text: 'Một vật có khối lượng đặt trong trọng trường sẽ có trọng lực tác dụng vào nó.' }
        ],
        answer: 'C',
        standard: 'Chương II · Trọng lực & Gia tốc rơi tự do',
        explanation:
          'Gia tốc trọng trường g thay đổi theo vĩ độ địa lý (lớn nhất ở hai cực và nhỏ nhất ở Xích đạo do Trái Đất hơi dẹt ở hai cực và ảnh hưởng của lực quán tính ly tâm khi Trái Đất tự quay). Vì P = m·g nên trọng lực có thay đổi theo vĩ độ → phát biểu C sai.'
      },
      {
        id: 'cn-40',
        label: 'Câu 40',
        shortNum: '40',
        chapter: 'Chương II: Động lực học chất điểm',
        text: 'Bạn cảm thấy mình nặng hơn khi:',
        options: [
          { key: 'A', text: 'Đi từ Xích đạo đến Nam cực.' },
          { key: 'B', text: 'Đi từ Bắc cực đến Xích đạo.' },
          { key: 'C', text: 'Đi theo một vĩ tuyến từ Tây sang Đông.' },
          { key: 'D', text: 'Đi theo một vĩ tuyến từ Đông sang Tây.' }
        ],
        answer: 'A',
        standard: 'Chương II · Sự phụ thuộc của g theo vĩ độ',
        explanation:
          'Khi đi từ Xích đạo đến Nam cực (hoặc Bắc cực), bán kính tới tâm Trái Đất giảm dần và lực quán tính ly tâm giảm dần về 0, nên gia tốc trọng trường g tăng lên. Do đó trọng lượng P = m·g tăng và bạn cảm thấy nặng hơn.'
      },

      /* ==================== CHƯƠNG III: ĐỘNG LỰC HỌC HỆ CHẤT ĐIỂM - VẬT RẮN ==================== */
      {
        id: 'cn-60',
        label: 'Câu 60',
        shortNum: '60',
        chapter: 'Chương III: Động lực học hệ chất điểm - Vật rắn',
        text: 'Chọn đáp án đúng. Chuyển động tịnh tiến là chuyển động trong đó mọi điểm thuộc vật đều có:',
        options: [
          { key: 'A', text: 'Cùng dạng quỹ đạo.' },
          { key: 'B', text: 'Cùng vectơ vận tốc.' },
          { key: 'C', text: 'Cùng vectơ gia tốc.' },
          { key: 'D', text: 'A, B, C đều đúng.' }
        ],
        answer: 'D',
        standard: 'Chương III · Chuyển động tịnh tiến vật rắn',
        explanation:
          'Trong chuyển động tịnh tiến, đoạn thẳng nối hai điểm bất kỳ trên vật luôn song song với chính nó. Vì vậy mọi điểm của vật đều vạch ra các quỹ đạo giống hệt nhau (cùng dạng quỹ đạo) và tại mỗi thời điểm đều có cùng vectơ vận tốc và vectơ gia tốc.'
      },
      {
        id: 'cn-61',
        label: 'Câu 61',
        shortNum: '61',
        chapter: 'Chương III: Động lực học hệ chất điểm - Vật rắn',
        text: 'Chuyển động lăn của bánh xe đạp trên mặt phẳng ngang là dạng chuyển động:',
        options: [
          { key: 'A', text: 'Tịnh tiến.' },
          { key: 'B', text: 'Tịnh tiến của trục bánh xe và quay quanh trục bánh xe.' },
          { key: 'C', text: 'Tròn.' },
          { key: 'D', text: 'Quay quanh trục bánh xe.' }
        ],
        answer: 'B',
        standard: 'Chương III · Chuyển động song phẳng của vật rắn',
        explanation:
          'Chuyển động lăn của bánh xe trên mặt phẳng ngang là chuyển động song phẳng, có thể phân tích thành tổng hợp của hai chuyển động: chuyển động tịnh tiến của khối tâm (trục bánh xe) và chuyển động quay quanh trục bánh xe.'
      },
      {
        id: 'cn-62',
        label: 'Câu 62',
        shortNum: '62',
        chapter: 'Chương III: Động lực học hệ chất điểm - Vật rắn',
        text: 'Chọn đáp án sai. Trong chuyển động quay của vật rắn, tất cả các điểm trên vật rắn:',
        options: [
          { key: 'A', text: 'Có quỹ đạo là đường tròn có tâm nằm trên trục quay.' },
          { key: 'B', text: 'Quay xung quanh một đường thẳng cố định gọi là trục quay.' },
          { key: 'C', text: 'Quay được các góc bằng nhau trong cùng một khoảng thời gian.' },
          { key: 'D', text: 'Có cùng vectơ vận tốc dài.' }
        ],
        answer: 'D',
        standard: 'Chương III · Chuyển động quay vật rắn',
        explanation:
          'Trong chuyển động quay quanh trục cố định, mọi điểm có cùng vận tốc góc ω và quay được góc Δφ như nhau trong cùng khoảng thời gian. Tuy nhiên vận tốc dài v = ω·r phụ thuộc vào khoảng cách r đến trục quay và hướng tiếp tuyến tại mỗi điểm khác nhau, nên KHÔNG có cùng vectơ vận tốc dài.'
      },
      {
        id: 'cn-63',
        label: 'Câu 63',
        shortNum: '63',
        chapter: 'Chương III: Động lực học hệ chất điểm - Vật rắn',
        text: 'Mô men quán tính của một vật rắn đối với trục quay cố định:',
        options: [
          { key: 'A', text: 'phụ thuộc vào mô men của ngoại lực gây ra chuyển động quay của vật rắn.' },
          { key: 'B', text: 'có giá trị dương hoặc âm tùy thuộc vào chiều quay của vật rắn.' },
          { key: 'C', text: 'không phụ thuộc vào sự phân bố khối lượng của vật rắn đối với trục quay.' },
          { key: 'D', text: 'đặc trưng cho mức quán tính của vật rắn trong chuyển động quay quanh trục ấy.' }
        ],
        answer: 'D',
        standard: 'Chương III · Mô men quán tính',
        explanation:
          'Mô men quán tính I = Σ m_i·r_i^2 luôn dương (I > 0), chỉ phụ thuộc vào khối lượng, hình dạng, sự phân bố khối lượng của vật và vị trí trục quay (không phụ thuộc ngoại lực hay chiều quay). Nó đặc trưng cho mức quán tính của vật rắn trong chuyển động quay quanh trục đó.'
      },

      /* ==================== CHƯƠNG VI: NGUYÊN LÝ I NHIỆT ĐỘNG HỌC ==================== */
      {
        id: 'cn-115',
        label: 'Câu 115',
        shortNum: '115',
        chapter: 'Chương VI: Nguyên lý I Nhiệt động học',
        text: 'Đối với một lượng khí xác định, quá trình nào sau đây là đẳng áp?',
        options: [
          { key: 'A', text: 'Nhiệt độ tuyệt đối không đổi, thể tích không đổi' },
          { key: 'B', text: 'Nhiệt độ tuyệt đối tăng, thể tích tăng tỉ lệ thuận với nhiệt độ' },
          { key: 'C', text: 'Nhiệt độ tuyệt đối giảm, thể tích tăng tỉ lệ nghịch với nhiệt độ' },
          { key: 'D', text: 'Cả A và B' }
        ],
        answer: 'B',
        standard: 'Chương VI · Định luật Gay-Lussac (Đẳng áp)',
        explanation:
          'Theo định luật Gay-Lussac, trong quá trình đẳng áp (p = const) của một lượng khí lý tưởng xác định thì V/T = const, nghĩa là thể tích V tỉ lệ thuận với nhiệt độ tuyệt đối T (nhiệt độ tăng thì thể tích tăng tỉ lệ thuận). Ở phương án A, cả T và V đều không đổi nên trạng thái khí không biến đổi (không phải một quá trình biến đổi trạng thái).'
      },
      {
        id: 'cn-116',
        label: 'Câu 116',
        shortNum: '116',
        chapter: 'Chương VI: Nguyên lý I Nhiệt động học',
        text: 'Biểu thức nào phù hợp với quá trình nén đoạn nhiệt:',
        options: [
          { key: 'A', text: 'ΔU = Q với Q < 0' },
          { key: 'B', text: 'ΔU = A với A > 0' },
          { key: 'C', text: 'ΔU = A với A < 0' },
          { key: 'D', text: 'ΔU = Q với Q > 0' }
        ],
        answer: 'B',
        standard: 'Chương VI · Quá trình đoạn nhiệt',
        explanation:
          'Quá trình đoạn nhiệt là quá trình hệ không trao đổi nhiệt với môi trường (Q = 0). Theo Nguyên lý I NĐLH: ΔU = A + Q ⇒ ΔU = A (quy ước A > 0 là công hệ nhận vào). Vì là quá trình nén (thể tích giảm), hệ nhận công từ bên ngoài nên A > 0 và nội năng tăng (ΔU > 0).'
      },
      {
        id: 'cn-117',
        label: 'Câu 117',
        shortNum: '117',
        chapter: 'Chương VI: Nguyên lý I Nhiệt động học',
        text: 'Theo nguyên lý 1 nhiệt động lực học thì:',
        options: [
          { key: 'A', text: 'Độ biến thiên nội năng của hệ bằng tổng công và nhiệt mà hệ nhận vào trong quá trình biến đổi.' },
          { key: 'B', text: 'Nhiệt mà hệ nhận vào trong quá trình biến đổi bằng tổng độ biến thiên nội năng và công do hệ sinh ra trong quá trình biến đổi đó.' },
          { key: 'C', text: 'Công mà hệ nhận vào trong quá trình biến đổi bằng tổng độ biến thiên nội năng và nhiệt tỏa ra trong quá trình biến đổi đó.' },
          { key: 'D', text: 'Tất cả đều đúng.' }
        ],
        answer: 'D',
        standard: 'Chương VI · Nguyên lý I Nhiệt động học',
        explanation:
          'Từ biểu thức Nguyên lý I NĐLH ΔU = A + Q (A: công hệ nhận, Q: nhiệt hệ nhận): • Ý A đúng: ΔU = A + Q. • Ý B đúng: Q = ΔU + A\' (với A\' = −A là công hệ sinh ra). • Ý C đúng: A = ΔU + Q\' (với Q\' = −Q là nhiệt hệ tỏa ra). Cả 3 phát biểu đều tương đương và đúng.'
      },

      /* ==================== CHƯƠNG VII: NGUYÊN LÝ II NHIỆT ĐỘNG HỌC ==================== */
      {
        id: 'cn-152',
        label: 'Câu 152',
        shortNum: '152',
        chapter: 'Chương VII: Nguyên lý II Nhiệt động học',
        text: 'Chọn phát biểu đúng:',
        options: [
          { key: 'A', text: 'Quá trình thuận nghịch là quá trình gồm một chuỗi các trạng thái cân bằng.' },
          { key: 'B', text: 'Quá trình không thuận nghịch không làm biến đổi môi trường xung quanh' },
          { key: 'C', text: 'Một động cơ nhiệt không thể sinh công nếu như nó trao đổi nhiệt đồng thời với hai nguồn nhiệt khác nhau.' },
          { key: 'D', text: 'Có thể chế tạo động cơ vĩnh cửu loại hai.' }
        ],
        answer: 'A',
        standard: 'Chương VII · Quá trình thuận nghịch & Động cơ nhiệt',
        explanation:
          'Quá trình thuận nghịch (diễn biến vô cùng chậm, không ma sát) là quá trình gồm một chuỗi liên tiếp các trạng thái cân bằng (A đúng). B sai vì quá trình không thuận nghịch luôn làm biến đổi môi trường xung quanh khi đưa hệ về trạng thái ban đầu; C sai vì động cơ nhiệt bắt buộc phải trao đổi nhiệt với ít nhất 2 nguồn nhiệt mới sinh công tuần hoàn được; D sai vì không thể chế tạo động cơ vĩnh cửu loại hai.'
      },
      {
        id: 'cn-153',
        label: 'Câu 153',
        shortNum: '153',
        chapter: 'Chương VII: Nguyên lý II Nhiệt động học',
        text: 'Tính chất của entropy là:',
        options: [
          { key: 'A', text: 'Entropy là một hàm của trạng thái' },
          { key: 'B', text: 'Entropy có tính cộng được' },
          { key: 'C', text: 'Entropi trong một hệ cô lập là một đại lượng bảo toàn' },
          { key: 'D', text: 'Tất cả đều đúng.' }
        ],
        answer: 'D',
        standard: 'Chương VII · Tính chất của Entropy',
        explanation:
          'Cả A (hàm trạng thái: ΔS chỉ phụ thuộc trạng thái đầu và cuối) và B (có tính cộng được: S = S_1 + S_2 + ...) đều là tính chất chuẩn của entropy, và bộ đề không có lựa chọn "Cả A và B" nên đáp án theo ngân hàng câu hỏi gốc là D. Lưu ý vật lý quan trọng về ý C: trong hệ cô lập, entropy chỉ bảo toàn (ΔS = 0) với quá trình thuận nghịch; còn với quá trình thực tế không thuận nghịch thì entropy tăng (ΔS > 0) — có thể đề gốc gõ thiếu từ "không phải" ở câu C.'
      },
      {
        id: 'cn-154',
        label: 'Câu 154',
        shortNum: '154',
        chapter: 'Chương VII: Nguyên lý II Nhiệt động học',
        text: 'Trong hệ cô lập, những quá trình xảy ra phải theo chiều mà:',
        options: [
          { key: 'A', text: 'Entropy của hệ không đổi.' },
          { key: 'B', text: 'Entropy của hệ không tăng' },
          { key: 'C', text: 'Entropy của hệ giảm' },
          { key: 'D', text: 'Entropy của hệ tăng' }
        ],
        answer: 'D',
        standard: 'Chương VII · Nguyên lý tăng Entropy',
        explanation:
          'Theo Nguyên lý II Nhiệt động lực học (Nguyên lý tăng Entropy), trong một hệ cô lập ΔS ≥ 0: mọi quá trình tự phát (không thuận nghịch) trong tự nhiên đều xảy ra theo chiều làm tăng entropy của hệ (ΔS > 0); chỉ quá trình thuận nghịch lý tưởng mới có ΔS = 0.'
      }
    ]
  },

  /* ==================== ĐỀ CŨ ĐƯỢC GIỮ NGUYÊN: VẼ KỸ THUẬT ==================== */
  {
    id: 'vkt-135',
    title: 'Đề Trắc Nghiệm Vẽ Kỹ Thuật',
    code: '135',
    subject: 'Vẽ Kỹ Thuật',
    durationMinutes: 20,
    sourceType: 'builtin',
    createdAt: '2026-12-08T10:00:00.000Z',
    description:
      'Đề trắc nghiệm Vẽ Kỹ Thuật (Mã đề 135) gồm 15 câu hỏi theo tiêu chuẩn TCVN 7285, TCVN 7286:2003, TCVN 8-20:2002 và TCVN 8-24:2002. Đã tích hợp đáp án chính xác và lời giải chi tiết.',
    questions: [
      {
        id: 'q1',
        label: 'Câu 1',
        text: 'Kích thước tiêu chuẩn khổ giấy A2 (Rộng x Dài) là:',
        options: [
          { key: 'A', text: '210 x 297 mm' },
          { key: 'B', text: '297 x 420 mm' },
          { key: 'C', text: '420 x 594 mm' },
          { key: 'D', text: '594 x 841 mm' }
        ],
        answer: 'C',
        standard: 'TCVN 7285:2003 (ISO 5457)',
        explanation:
          'Các khổ giấy tiêu chuẩn dãy A: A0 (841 x 1189 mm), A1 (594 x 841 mm), A2 (420 x 594 mm), A3 (297 x 420 mm), A4 (210 x 297 mm). Do đó khổ A2 là 420 x 594 mm.'
      },
      {
        id: 'q2',
        label: 'Câu 2',
        text: 'Theo tiêu chuẩn bản vẽ kỹ thuật, nét liền đậm được sử dụng để biểu diễn:',
        options: [
          { key: 'A', text: 'Khung bản vẽ, khung tên' },
          { key: 'B', text: 'Đường bao thấy, giao tuyến thấy' },
          { key: 'C', text: 'A và B đều đúng' },
          { key: 'D', text: 'A và B đều sai' }
        ],
        answer: 'C',
        standard: 'TCVN 8-24:2002',
        explanation:
          'Nét liền đậm được dùng để vẽ đường bao thấy, cạnh thấy, giao tuyến thấy của vật thể và cũng dùng để vẽ khung bản vẽ, đường bao khung tên.'
      },
      {
        id: 'q3',
        label: 'Câu 3',
        text: 'Theo tiêu chuẩn vẽ kỹ thuật, loại đường nét nào được sử dụng để biểu diễn trục đối xứng:',
        options: [
          { key: 'A', text: 'Nét liền đậm' },
          { key: 'B', text: 'Nét liền mảnh' },
          { key: 'C', text: 'Nét đứt gạch mảnh' },
          { key: 'D', text: 'Nét chấm gạch mảnh' }
        ],
        answer: 'D',
        standard: 'TCVN 8-24:2002',
        explanation:
          'Trục đối xứng và đường tâm được biểu diễn bằng nét chấm gạch mảnh (nét gạch dài chấm mảnh).'
      },
      {
        id: 'q4',
        label: 'Câu 4',
        text: 'Theo TCVN 7286:2003, tỉ lệ bản vẽ được phân loại thành:',
        options: [
          { key: 'A', text: 'Phóng to' },
          { key: 'B', text: 'Thu nhỏ' },
          { key: 'C', text: 'Nguyên hình' },
          { key: 'D', text: 'Cả 3 đáp án đều đúng' }
        ],
        answer: 'D',
        standard: 'TCVN 7286:2003 (ISO 5455)',
        explanation:
          'TCVN 7286:2003 chia tỉ lệ bản vẽ thành 3 loại: Tỉ lệ nguyên hình (1:1), tỉ lệ phóng to (X:1) và tỉ lệ thu nhỏ (1:X).'
      },
      {
        id: 'q5',
        label: 'Câu 5',
        text: 'Một hệ thống xử lý nước thải có chiều dài 5,6m, giả thiết bản vẽ sử dụng tỉ lệ "1/20". Vậy hệ thống xử lý này có chiều dài biểu diễn trên bản vẽ là:',
        options: [
          { key: 'A', text: '282 mm' },
          { key: 'B', text: '280 mm' },
          { key: 'C', text: '284 mm' },
          { key: 'D', text: 'Đáp án khác' }
        ],
        answer: 'B',
        standard: 'Công thức tỉ lệ',
        explanation:
          'Đổi 5,6 m = 5600 mm. Chiều dài biểu diễn trên bản vẽ ở tỉ lệ 1/20 là: 5600 / 20 = 280 mm.'
      },
      {
        id: 'q6',
        label: 'Câu 6',
        text: 'Khi biểu diễn kích thước của vật thể, đường dóng và đường kích thước được vẽ bằng:',
        options: [
          { key: 'A', text: 'Nét liền đậm' },
          { key: 'B', text: 'Nét đứt gạch mảnh' },
          { key: 'C', text: 'Nét liền mảnh' },
          { key: 'D', text: 'Nét gạch dài chấm mảnh' }
        ],
        answer: 'C',
        standard: 'TCVN 8-24:2002',
        explanation:
          'Đường dóng (đường gióng kích thước) và đường kích thước đều được quy định vẽ bằng nét liền mảnh.'
      },
      {
        id: 'q7',
        label: 'Câu 7',
        text: 'Nét vẽ được sử dụng biểu diễn trục tâm của hình tròn là:',
        options: [
          { key: 'A', text: 'Nét liền đậm' },
          { key: 'B', text: 'Nét đứt gạch mảnh' },
          { key: 'C', text: 'Nét liền mảnh' },
          { key: 'D', text: 'Nét gạch dài chấm mảnh' }
        ],
        answer: 'D',
        standard: 'TCVN 8-24:2002 (Loại 04.1)',
        explanation:
          'Trục tâm (đường tâm) của hình tròn, hình trụ, lỗ tròn được vẽ bằng nét gạch dài chấm mảnh.'
      },
      {
        id: 'q8',
        label: 'Câu 8',
        text: 'Tỉ lệ bản vẽ nào hạn chế sử dụng?',
        options: [
          { key: 'A', text: '3/1' },
          { key: 'B', text: '1/5' },
          { key: 'C', text: '1/30' },
          { key: 'D', text: 'Cả A và C' }
        ],
        answer: 'D',
        standard: 'TCVN 7286:2003',
        explanation:
          'Dãy tỉ lệ tiêu chuẩn khuyến nghị chỉ dùng các bội số của 2, 5, 10 (như 1:5, 1:10, 1:20, 2:1, 5:1...). Các tỉ lệ 3/1 và 1/30 không thuộc dãy tiêu chuẩn nên hạn chế sử dụng.'
      },
      {
        id: 'q7b',
        label: 'Câu 7 (tiếp)',
        text: 'Một thiết bị xử lý nước được biểu diễn trên giấy với chiều cao 12,5 cm. Nếu hình này được biểu diễn với tỉ lệ 1/50 thì chiều cao thực tế của thiết bị này là:',
        options: [
          { key: 'A', text: '6250 mm' },
          { key: 'B', text: '6200 mm' },
          { key: 'C', text: '625' },
          { key: 'D', text: 'Không có đáp án đúng' }
        ],
        answer: 'A',
        standard: 'Công thức tỉ lệ',
        explanation:
          'Đổi 12,5 cm = 125 mm. Vì tỉ lệ bản vẽ là 1/50 nên chiều cao thực tế là: 125 x 50 = 6250 mm (tức 6,25 m). Đáp án C thiếu đơn vị đo.'
      },
      {
        id: 'q9',
        label: 'Câu 9',
        text: 'Đơn vị chiều dài được sử dụng trên bản vẽ kỹ thuật là:',
        options: [
          { key: 'A', text: 'Mét (m)' },
          { key: 'B', text: 'Centimet (cm)' },
          { key: 'C', text: 'Milimet (mm)' },
          { key: 'D', text: 'Đơn vị khác' }
        ],
        answer: 'C',
        standard: 'TCVN 5705:1993',
        explanation:
          'Đơn vị đo chiều dài mặc định trên bản vẽ kỹ thuật là milimét (mm) và không cần ghi ký hiệu "mm" sau con số kích thước.'
      },
      {
        id: 'q10',
        label: 'Câu 10',
        text: 'Theo tiêu chuẩn vẽ kỹ thuật, loại đường nét nào được sử dụng để biểu diễn ký hiệu vật liệu:',
        options: [
          { key: 'A', text: 'Nét liền đậm' },
          { key: 'B', text: 'Nét liền mảnh' },
          { key: 'C', text: 'Nét đứt gạch mảnh' },
          { key: 'D', text: 'Nét chấm gạch mảnh' }
        ],
        answer: 'B',
        standard: 'TCVN 8-24:2002',
        explanation:
          'Đường gạch mặt cắt (ký hiệu vật liệu trên mặt cắt) được vẽ bằng nét liền mảnh.'
      },
      {
        id: 'q11',
        label: 'Câu 11',
        text: 'Theo TCVN 7286:2003, tỉ lệ thu nhỏ của hình vẽ bao gồm:',
        options: [
          { key: 'A', text: '1/2 ; 1/4 ; 1/5 ; 1/20' },
          { key: 'B', text: '1/5 ; 1/10 ; 1/20 ; 1/100' },
          { key: 'C', text: '1/2,5 ; 1/5 ; 1/10 ; 1/50' },
          { key: 'D', text: '1/5 ; 1/10 ; 1/20 ; 1/25' }
        ],
        answer: 'B',
        standard: 'TCVN 7286:2003',
        explanation:
          'Theo bảng tỉ lệ thu nhỏ chuẩn TCVN 7286:2003 gồm: 1:2, 1:5, 1:10, 1:20, 1:50, 1:100, 1:200, 1:500, 1:1000... Các tỉ lệ 1/4, 1/2,5 và 1/25 không nằm trong dãy chuẩn này, nên B là đáp án đúng.'
      },
      {
        id: 'q12',
        label: 'Câu 12',
        text: 'Một hệ thống xử lý nước thải có chiều dài 40m, nếu trình bày hệ thống trên bản vẽ khổ giấy A2 thì tỉ lệ hình vẽ thích hợp được sử dụng là:',
        options: [
          { key: 'A', text: '1/100' },
          { key: 'B', text: '1/150' },
          { key: 'C', text: '1/175' },
          { key: 'D', text: '1/200' }
        ],
        answer: 'A',
        standard: 'TCVN 7285 & TCVN 7286:2003',
        explanation:
          'Khổ giấy A2 có chiều dài 594 mm (trừ lề khung bản vẽ còn khoảng 559 mm). Với chiều dài thực 40 m = 40.000 mm, chọn tỉ lệ tiêu chuẩn 1/100 cho kích thước hình vẽ là 400 mm — cân đối, rõ nét, chừa đủ chỗ cho đường kích thước và chú thích (1/150 và 1/175 không phải tỉ lệ tiêu chuẩn; 1/200 chỉ dài 200 mm nên quá nhỏ so với khổ A2).'
      },
      {
        id: 'q13',
        label: 'Câu 13',
        text: 'Theo tiêu chuẩn TCVN 8-20:2002, chiều rộng của các nét rất đậm, nét đậm và nét mảnh tuân theo tỷ lệ:',
        options: [
          { key: 'A', text: '3 : 2 : 1' },
          { key: 'B', text: '4 : 2 : 1' },
          { key: 'C', text: '4 : 2 : 1,5' },
          { key: 'D', text: '3 : 1,5 : 1' }
        ],
        answer: 'B',
        standard: 'TCVN 8-20:2002 (ISO 128-20)',
        explanation:
          'TCVN 8-20:2002 quy định tỉ lệ chiều rộng nét mảnh : nét đậm : nét rất đậm là 1 : 2 : 4, tương đương nét rất đậm : nét đậm : nét mảnh là 4 : 2 : 1.'
      },
      {
        id: 'q14',
        label: 'Câu 14',
        text: 'Kích thước trên bản vẽ là:',
        options: [
          { key: 'A', text: 'Phụ thuộc vào tỉ lệ của hình biểu diễn' },
          { key: 'B', text: 'Kích thước thật' },
          { key: 'C', text: 'Phụ thuộc độ chính xác của hình biểu diễn' },
          { key: 'D', text: 'Tất cả đều đúng' }
        ],
        answer: 'B',
        standard: 'TCVN 5705:1993',
        explanation:
          'Con số kích thước ghi trên bản vẽ kỹ thuật luôn biểu thị kích thước thật của vật thể, hoàn toàn không phụ thuộc vào tỉ lệ vẽ hay độ chính xác của hình biểu diễn.'
      }
    ]
  },
  {
    id: 'ai-demo-202',
    title: 'Đề Kiểm Tra Tin Học & Khoa Học (Chưa có đáp án — Test Gemini AI)',
    code: '202',
    subject: 'Tin Học',
    durationMinutes: 15,
    sourceType: 'word-demo',
    createdAt: '2026-12-09T09:00:00.000Z',
    description:
      'Bộ đề mẫu gồm 5 câu hỏi cố tình chưa điền sẵn đáp án và lời giải để quản trị viên hoặc thí sinh trải nghiệm tính năng Gemini AI tự động phân tích, tìm đáp án đúng và viết lời giải chi tiết.',
    questions: [
      {
        id: 'aiq1',
        label: 'Câu 1',
        text: 'Trong hệ nhị phân, giá trị thập phân của số 10110 (cơ số 2) là bao nhiêu?',
        options: [
          { key: 'A', text: '20' },
          { key: 'B', text: '22' },
          { key: 'C', text: '24' },
          { key: 'D', text: '26' }
        ],
        answer: '',
        standard: '',
        explanation: ''
      },
      {
        id: 'aiq2',
        label: 'Câu 2',
        text: 'Giao thức nào sau đây hoạt động ở tầng Ứng dụng (Application Layer) dùng để truyền tải siêu văn bản có mã hóa bảo mật?',
        options: [
          { key: 'A', text: 'FTP' },
          { key: 'B', text: 'SMTP' },
          { key: 'C', text: 'HTTPS' },
          { key: 'D', text: 'ICMP' }
        ],
        answer: '',
        standard: '',
        explanation: ''
      },
      {
        id: 'aiq3',
        label: 'Câu 3',
        text: 'Độ phức tạp thời gian trung bình của thuật toán Tìm kiếm nhị phân (Binary Search) trên mảng đã sắp xếp gồm n phần tử là:',
        options: [
          { key: 'A', text: 'O(1)' },
          { key: 'B', text: 'O(log n)' },
          { key: 'C', text: 'O(n)' },
          { key: 'D', text: 'O(n log n)' }
        ],
        answer: '',
        standard: '',
        explanation: ''
      },
      {
        id: 'aiq4',
        label: 'Câu 4',
        text: 'Trong cấu trúc dữ liệu Ngăn xếp (Stack), nguyên tắc hoạt động của các phần tử là gì?',
        options: [
          { key: 'A', text: 'FIFO (Vào trước ra trước)' },
          { key: 'B', text: 'LIFO (Vào sau ra trước)' },
          { key: 'C', text: 'Truy cập ngẫu nhiên theo khóa băm' },
          { key: 'D', text: 'Ưu tiên theo giá trị nhỏ nhất' }
        ],
        answer: '',
        standard: '',
        explanation: ''
      },
      {
        id: 'aiq5',
        label: 'Câu 5',
        text: 'Lệnh Git nào dùng để đẩy các commit từ nhánh cục bộ lên kho lưu trữ từ xa (remote repository) trên GitHub?',
        options: [
          { key: 'A', text: 'git pull' },
          { key: 'B', text: 'git fetch' },
          { key: 'C', text: 'git push' },
          { key: 'D', text: 'git clone' }
        ],
        answer: '',
        standard: '',
        explanation: ''
      }
    ]
  }
];
