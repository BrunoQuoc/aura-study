# AURA Study Classic: Đề và học liệu lớp 6

## Hướng sản phẩm

Tham khảo cách tách tự học, bài tập, học liệu và luyện thi của [QI LMS](https://qlms.vn/). Cổng học sinh QLMS yêu cầu đăng nhập; phiên bản AURA này không sao chép màn hình phía sau đăng nhập. Giữ chương trình theo SGK đang có và cho Admin bổ sung nguồn ngoài ngay trên máy.

## Phạm vi bản đầu

- **Admin:** tự tạo đề trắc nghiệm từ ngân hàng AURA. Chọn môn, cả môn/chương/bài, số câu. Lấy câu không trùng nội dung đã có và đảo vị trí phương án; xem đáp án trước khi hiện đề. Báo đúng số câu sẵn có, không phát sinh câu giả để đủ số lượng.
- **Admin:** thêm bài giảng, bài kiểm tra hoặc đề thi PDF (tối đa 15 MiB/tệp), phân loại theo môn và phạm vi SGK. PDF có thể dùng nguyên bản. Với đề trắc nghiệm A/B/C/D, nhập đáp án theo thứ tự để học sinh có phiếu trả lời được chấm ngay. Bản nháp chưa hiện cho học sinh. Nút “Hiện cho học sinh” do Admin bấm, không có bước chuyển người duyệt.
- **Học sinh:** vào học theo SGK, bài được giao cũ, hoặc kho đề và tài liệu bổ sung từ Trang chủ. Có bộ lọc theo môn và loại. Đề có đáp án thì chấm được, tài liệu hoặc đề không có đáp án chỉ tải PDF. Admin thấy kết quả mới nhất của từng đề trên máy.
- Dữ liệu thêm nằm trong trình duyệt của bản Classic, không truyền lên máy chủ, không trộn với app có tài khoản, không đồng bộ hoặc sao lưu qua tính năng sao lưu cũ. Nên giữ bản PDF gốc. Không dùng đây làm hệ thống thi chính thức hay để lưu thông tin cá nhân.

## Chưa có

Bóc câu hỏi/OCR từ PDF; đề tự luận chấm tự động;  đồng hồ thi và lịch thi; tiến độ theo từng học sinh. Xem [luồng giao bài với hạn nộp](./aura-classic-homework.md) cho đề mới. Bài giảng PDF mới được gắn nhãn chương/bài trong kho bổ sung, không thay thế bài học SGK và chưa chèn vào trang SGK. Tạo đề không biến các mục hiện chỉ có link NXB thành bài giảng AURA; 88 bài chưa biên soạn vẫn là hạng mục riêng.

## Kiểm thử

`node tests/classic-learning-hub-browser.cjs` với `playwright-core` và `CHROMIUM_BIN` trỏ đến Chromium. Kiểm thử dùng hồ sơ/trình duyệt giả lập với dữ liệu mẫu và không kết nối dịch vụ bên ngoài.
