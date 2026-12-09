/**
 * EderZota — Built-in Exam Dataset & Storage Keys
 * Includes:
 * 1. Đề Trắc Nghiệm Vẽ Kỹ Thuật — Mã đề 135 (15 câu, đầy đủ đáp án & giải chi tiết)
 * 2. Đề Luyện Tập Tổng Hợp (Mẫu chưa có đáp án — dùng thử tính năng Gemini AI tự giải)
 */

window.EDERZOTA_STORAGE_KEYS = {
  EXAMS: 'ederzota_exams_v2',
  HISTORY: 'ederzota_history_v2',
  ADMIN_PIN: 'ederzota_admin_pin_v2',
  GEMINI_KEY: 'ederzota_gemini_api_key',
  GEMINI_MODEL: 'ederzota_gemini_model'
};

window.EDERZOTA_DEFAULT_EXAMS = [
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
