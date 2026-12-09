# EderZota

Hệ thống tạo đề thi trực tuyến, quản trị ngân hàng đề từ tệp **Microsoft Word (`.docx`)**, **PDF (`.pdf`)** & **TXT**, chấm điểm tự động và tích hợp **Google Gemini AI** tự động giải bài — thiết kế theo cấu trúc và trải nghiệm **Azota**.

Toàn bộ giao diện sử dụng biểu tượng **Font Awesome 6** và bộ logo/icon đồ họa thiết kế riêng (không dùng emoji). Ứng dụng chạy hoàn toàn phía trình duyệt (static HTML/CSS/JS), sẵn sàng đẩy lên **GitHub** và bật **GitHub Pages** không cần máy chủ backend.

## Tính năng nổi bật

- **Cấu trúc giống Azota**:
  - Thanh điều hướng bên trái (sidebar cố định trên PC, ngăn kéo trượt trên di động) phân tách rõ khu vực **Học sinh** và **Giáo viên / Quản trị Admin**.
  - **Kho đề thi**: tìm kiếm, lọc theo môn học, nhập mã đề nhanh (`135`, `202`), hiển thị trạng thái đề đã đủ đáp án hay cần AI giải.
  - **Phòng thi 2 cột**: đề thi bên trái, đồng hồ đếm ngược + phiếu trả lời trắc nghiệm (chuyển câu nhanh, đánh dấu xem lại) cố định bên phải, tự động chấm điểm hệ 10, chế độ luyện tập hiện đáp án ngay, lọc câu đúng/sai và hỗ trợ In / Lưu PDF.
- **Khu vực Quản trị Admin** (mã PIN mặc định: `1234`, có thể đổi trong Cài đặt):
  - **Nhập đề từ file Word (`.docx`) & PDF (`.pdf`)**:
    - Đọc trực tiếp tệp Word (`.docx`) trên trình duyệt (JSZip OOXML + Mammoth.js), tự động nhận diện đáp án gạch chân, tô đỏ, tô sáng (highlight), đánh dấu `*A.`, dòng `Đáp án:` hoặc bảng đáp án cuối trang.
    - Đọc trực tiếp tệp **PDF (`.pdf`)** bằng **PDF.js** (hỗ trợ tái dựng dòng/cột câu hỏi) và tích hợp **Gemini Vision AI** để OCR trích xuất & giải tự động cả những tệp **PDF dạng scan / ảnh chụp / công thức phức tạp**.
  - **Tải file mẫu (`.pdf` & `.docx`)**: có sẵn đề mẫu `.pdf` và 2 tệp Word `.docx` (có đáp án gạch chân & chưa có đáp án) để kiểm thử ngay.
  - **Trình chỉnh sửa câu hỏi trực quan**: thêm/sửa/xóa câu hỏi, chọn đáp án đúng, nhập căn cứ tiêu chuẩn và lời giải chi tiết.
  - **Bảng điểm & Xuất CSV**: thống kê lượt nộp bài theo từng đề và xuất file `.csv` chuẩn UTF-8 mở tốt trên Excel.
  - **Sao lưu & Phục hồi JSON**: xuất/nhập toàn bộ đề thi dưới dạng tệp `.json`.
- **Tích hợp Google Gemini AI tự động giải đề**:
  - Tự động phát hiện các câu hỏi trong file Word chưa có đáp án hoặc chưa có lời giải.
  - Bấm 1 nút để Gemini AI (`gemini-3.1-flash-lite`, `gemini-3-flash-preview`, `gemini-3.5-flash`, `gemini-3.1-pro-preview`) giải hàng loạt hoặc giải riêng từng câu hỏi, tự điền đáp án đúng và viết lời giải chi tiết bằng tiếng Việt.
  - Khóa API được lưu cục bộ trong `localStorage` của trình duyệt người dùng, **không bao giờ lưu vào mã nguồn GitHub**.

## Cấu trúc thư mục

```text
EderZota/
├── index.html                   # Giao diện chính (Azota layout + Admin Portal)
├── styles.css                   # Stylesheet responsive & hỗ trợ in PDF
├── data.js                      # Dữ liệu đề mẫu tích hợp sẵn (Mã 135 & Mã 202)
├── docx-parser.js               # Bộ đọc file Word (.docx) & tạo file Word mẫu
├── gemini-ai.js                 # Tích hợp Google Gemini REST API tự giải bài
├── app.js                       # Logic điều khiển ứng dụng, phòng thi & Admin
├── assets/
│   ├── logo-ederzota.png        # Logo ứng dụng EderZota
│   ├── favicon.png              # Favicon trình duyệt
│   ├── icon-word-ai.png         # Biểu tượng Word + Gemini AI
│   └── icon-exam-portal.png     # Biểu tượng phòng thi trực tuyến
└── .github/workflows/pages.yml  # Tự động triển khai lên GitHub Pages
```

## Chạy thử cục bộ

Mở trực tiếp `index.html` hoặc chạy máy chủ tĩnh bằng Python:

```bash
python3 -m http.server 8765
```

Sau đó truy cập `http://localhost:8765`.

## Hướng dẫn cấu hình Gemini AI

1. Lấy khóa API miễn phí tại [Google AI Studio](https://aistudio.google.com/apikey).
2. Vào mục **Cài đặt Gemini AI** trong khu vực **Admin** (mã PIN mặc định: `1234`).
3. Dán khóa API, chọn model (khuyên dùng `gemini-3.1-flash-lite`) và bấm **Kiểm tra kết nối API**.
4. Vào mục **Thêm đề Word / AI**, tải lên tệp `.docx` chưa có đáp án (hoặc tải file mẫu ngay trên trang) để Gemini AI tự động giải.

## Đồng bộ đề thi giữa nhiều máy (Máy 1 tạo đề -> Máy 2 tự thấy)

Vì GitHub Pages là website tĩnh, dữ liệu tạo mới mặc định chỉ nằm trong `localStorage` của máy tạo đề. EderZota hỗ trợ **2 cách đồng bộ đa thiết bị**:

1. **Tự động đồng bộ qua GitHub Cloud (Khuyên dùng)**:
   - Trên **máy Admin (Máy 1)**, vào **Admin -> Cài đặt AI & Cloud -> Đồng bộ Đề Thi Đa Thiết Bị (GitHub Cloud)**.
   - Tạo 1 Fine-grained Personal Access Token tại [GitHub Tokens](https://github.com/settings/personal-access-tokens/new) (chọn repo `EderZota`, cấp quyền **Contents: Read and write**) và dán vào ô Token (chỉ lưu cục bộ trên máy Admin).
   - Từ đó về sau, mỗi khi Admin tạo, sửa hoặc xóa đề thi, EderZota sẽ tự động cập nhật tệp `exams-cloud.json` trên GitHub. **Máy 2, điện thoại và học sinh mở web lên là tự động thấy đề mới** (không cần nhập Token hay đăng nhập).
2. **Chia sẻ nhanh qua Link đề thi (Không cần Token)**:
   - Bấm nút **Chia sẻ link** trên bất kỳ đề nào để sao chép đường dẫn nén (`#exam=...`) gửi sang Máy 2. Khi Máy 2 mở link, đề thi sẽ tự động được lưu vào Kho đề thi và mở ngay.

## Triển khai lên GitHub Pages

```bash
git push origin main
```

Trên GitHub repository, vào **Settings -> Pages -> Build and deployment**, chọn **Source: GitHub Actions** (đã tích hợp sẵn workflow `.github/workflows/pages.yml`) hoặc **Deploy from a branch** (`main` / `root`).
