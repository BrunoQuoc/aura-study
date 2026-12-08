# AURA STUDY — Admin nhận nguồn, soạn và phát hành học liệu

Giữ giao diện 28/10, Student mở thẳng. Một quy trình trong Admin: **Nhận nguồn → Phân loại → Soạn → Kiểm tra → Phát hành**. Không dùng quyền truy cập Student cho việc đăng ký nguồn hoặc sửa đề.

## Nguồn
- SGK chính thống: lưu NXB, bộ, lớp, môn, tập, ấn bản, URL, mục lục, thời điểm kiểm tra, phiên bản. Chỉ dẫn người học tới nguồn chính thức; không chép toàn văn hoặc nhận quyền phát hành từ một URL.
- Đề thi, bài mẫu, tài liệu Admin đưa vào: giữ tệp gốc, mã vân tay nội dung, nguồn, quyền sử dụng, môn/phạm vi và tệp ảnh. Không liên hệ nhà xuất bản qua kênh ngoài. Không gắn kỳ thi nếu nguồn không ghi hoặc không có quy tắc suy luận đã chốt.
- Đồng bộ SGK đích: một tác vụ máy chủ đọc danh mục/nguồn chính thức được phép, xác thực miền gốc và miền chuyển hướng, thông tin ấn bản và loại dữ liệu. So sánh theo khóa nguồn và hash, nhập phiên bản mới khi có khác biệt xác thực, không tạo trùng. Khi nguồn lỗi, giữ bản tốt gần nhất và hiện ngày kiểm tra/lỗi; không xóa hoặc đoán mục lục. Nguồn đã đăng ký không qua nút duyệt như đề thi.
- Không bật tác vụ tự cập nhật trước khi có endpoint/định dạng ổn định đã được xác nhận và kiểm thử khôi phục. Bản trình duyệt không tải ngầm toàn văn, không giả rằng tự cập nhật NXB khi chỉ hiển thị danh mục tĩnh.

## Đầu ra
- **Bài dạy**: mục tiêu, khởi động, hướng dẫn, luyện tập, củng cố.
- **Bài học**: mục tiêu, kiến thức, ví dụ, bài luyện; ghi rõ phần tự biên soạn và nguồn tham chiếu.
- **Đề kiểm tra**: ma trận, câu/hình, đáp án và thang điểm tách riêng. Thiếu hình hoặc đáp án: không chấm tự động. Không phát hành theo cơ chế tự cập nhật SGK. Chưa mở phát hành đề trong bản cục bộ.
- AI/OCR là bước soạn bản nháp sau khi có quyền sử dụng, giữ trang/mục nguồn và cờ thiếu dữ liệu. Người soạn xác nhận nội dung trước khi phát hành; xác nhận nội dung không phải xác thực đăng nhập.

## Lớp giao diện hiện tại
- Admin: kho PDF cục bộ tối đa 15 MiB, chống trùng bằng SHA-256, tạo khung bản nháp và chỉnh tay. Bài học/bài dạy có nội dung mới có thể phát hành trong cùng trình duyệt. Đề giữ nháp.
- Student: danh mục Toán 6 Kết nối tri thức Tập 1/2 và bài học đã phát hành; không truy xuất tệp PDF đầu vào hay đề nháp qua giao diện Student. Giao diện cục bộ không mô phỏng phân quyền bảo mật nhiều người dùng.
- Không đụng dữ liệu của bản máy chủ, không đồng bộ, không chấm thi chính thức. Phải bổ sung sao lưu/khôi phục trước khi dùng dữ liệu quan trọng.
