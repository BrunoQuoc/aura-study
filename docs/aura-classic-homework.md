# AURA Study Classic: Bài được giao

## Luồng dùng thử

1. Trong [Admin](https://brunoquoc.github.io/aura-study/classic-20261028/admin-direct.html#de-va-hoc-lieu), tạo đề từ ngân hàng hoặc nhập PDF kiểm tra và bấm **Hiện cho học sinh**.
2. Bấm **Giao đề này** hoặc vào [Giao bài & xem kết quả](https://brunoquoc.github.io/aura-study/classic-20261028/admin-direct.html#bai-duoc-giao). Chọn hồ sơ và hạn nộp theo giờ Việt Nam.
3. Trên cùng trình duyệt, mở [Học sinh](https://brunoquoc.github.io/aura-study/classic-20261028/student-direct.html). Trang chủ có **Cần làm hôm nay**, còn [Bài được giao](https://brunoquoc.github.io/aura-study/classic-20261028/student-direct.html#bai-duoc-giao) có bộ lọc Chưa làm, Quá hạn, Đã nộp, Đã chấm.
4. Đề trắc nghiệm được chấm ngay, có giải thích khi ngân hàng có lời giải. Câu Toán sinh từ bài có liên kết trở lại bài tương ứng. Với PDF không có đáp án, học sinh nhập bài làm dạng văn bản và Admin nhập điểm /10.
5. Admin mở lại trang giao bài để xem trạng thái và điểm. Ẩn đề khỏi kho tự luyện không thu hồi bài đã giao. Không nộp lần hai hoặc sau hạn. Chế độ tự luyện cũ vẫn cho làm lại.

## Dữ liệu và phạm vi

Dùng hồ sơ cục bộ đang có, mở rộng kho đề riêng của Classic từ phiên bản 1 lên 2 mà không xóa kho cũ. Cần dùng cùng trình duyệt trên cùng thiết bị. Hồ sơ là bộ lọc trên máy, không phải cơ chế bảo mật hay tài khoản đăng nhập. Không dùng cho kỳ thi chính thức. Chưa đồng bộ, chưa lưu nháp bài đang gõ và chức năng sao lưu cũ chưa gồm bài giao mới. Luồng bài Phân số thử nghiệm và giao diện đăng nhập riêng không thay đổi.

## Kiểm thử

`node tests/classic-homework-browser.cjs` với `playwright-core` và `CHROMIUM_BIN`. Dùng hồ sơ, đề và PDF thử nghiệm; không đọc dữ liệu của chủ tài khoản.
