# AURA Study · Bản thử quy trình lớp 6
Bản thử độc lập, dùng dữ liệu giả lập. Không thay Classic. Không nhập dữ liệu thật, không đưa cổng thử ra Internet, không tải tệp không tin cậy lên máy thử.

## Mở trên Windows
1. Giải nén. Máy cần Node.js 22 trở lên.
2. Mở `Mo-AURA-Study.cmd`. Cửa sổ dòng lệnh in mật khẩu Quản trị vào lần khởi động đầu tiên; giữ lại mật khẩu này. Trình duyệt mở ở `http://127.0.0.1:3066`.
3. Đăng nhập mã `ADMIN` và mật khẩu trong cửa sổ lệnh. Tạo hồ sơ tên giả, giữ mã HS và PIN được hiển thị một lần.
4. Dùng một cửa sổ riêng tư hoặc hồ sơ trình duyệt khác để đăng nhập Học sinh. Hai phiên dùng cùng dữ liệu máy chủ, không dùng chung dữ liệu trình duyệt.
5. Từ Quản trị, mở “Bài & đề”, giao “Đề mẫu · Toán 6 · Chương I”. Từ Học sinh, mở phòng thi, thử gõ tự luận và nộp ảnh mẫu. Quay lại Quản trị để chấm và trả điểm.

Chạy thủ công: `node server.mjs`. Nếu cần định sẵn mật khẩu thử, đặt biến `AURA_ADMIN_PASSWORD` (tối thiểu 12 ký tự) trước lần chạy đầu, không đưa mật khẩu vào mã nguồn. Mặc định chỉ nghe cổng nội bộ máy. Phiên bản này không có trang thử online hay hỗ trợ HTTPS mặc định. Có thể thử bằng iPad trên Wi‑Fi riêng tin cậy với dữ liệu giả: cấu hình biến `AURA_HOST` là địa chỉ IPv4 riêng của Windows trước khi chạy, rồi dùng `http://ĐỊA_CHỈ_IP:3066` trên cả máy và iPad. Không mở port ra Internet. Chỉ thử nếu được phép trên mạng đó. Camera/trình duyệt có thể yêu cầu dùng ảnh có sẵn thay vì chụp trực tiếp.
 
## Nhập dữ liệu mẫu
- Đề mẫu có 4 câu, gồm trắc nghiệm, phân số tương đương, tự luận gõ và tự luận ảnh.
- Cho phép dán đề theo mẫu `Câu 1. Tính 1 + 2` rồi một dòng `A. 2 B. 3 C. 4`. Đáp án riêng dùng dạng `1 B, 2 C`.
- Nhập PDF có chữ cần `pdfinfo` và `pdftotext` (Poppler), đặt trong PATH; tối đa 4 MiB và 12 trang mỗi file. Không có Poppler thì vẫn dán văn bản và dùng đề mẫu được. Không xử lý OCR/quét ảnh, không tự lấy hình từ PDF. Trình đọc PDF chỉ dùng cục bộ với tài liệu thử tin cậy.
- “Bài học” và “Bài mẫu” tạo các mục nháp từ văn bản nguồn, người duyệt soạn phần ví dụ, lời giảng và bài luyện trước khi xuất bản. Chưa phải AI biên soạn mọi môn.
- Bộ giải dùng lại bộ giải có giới hạn từ Classic; câu không giải chắc để trống, phải duyệt trước khi xuất bản. Trắc nghiệm và đáp số dạng số/phân số tự chấm; hai loại tự luận chấm tay.
- Dùng lại 7 bài chương I Toán 6 của Classic làm mẫu; link nguồn SGK, không nhúng ảnh trang. Chưa đủ chương trình lớp 6.

## Độc lập với Classic
Máy chủ lưu bản thử trong thư mục `.private` nằm cùng mã nguồn (hoặc đường dẫn AURA_DATA). Không chứa bản sao lưu Classic và không có bộ nhập chuyển dữ liệu cũ. Cần thiết kế lưu trữ, bảo mật và kiểm tra khôi phục riêng trước khi dùng dữ liệu thật. Bản thử một tiến trình, không dùng cho sản xuất.

Kiểm tra tự động: `tests/browser.cjs` cần playwright-core và biến CHROMIUM_BIN trỏ đến Chromium, Poppler để kiểm thử PDF. Kịch bản dùng cơ sở dữ liệu tạm và tài khoản giả; thử tạo hồ sơ, phân quyền, đọc PDF + đáp án, giao bài, đếm giờ, ảnh + chữ, chấm, đổi PIN, lịch, hết giờ, khởi động lại.
