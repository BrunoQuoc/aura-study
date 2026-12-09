# AURA Study Classic: Một trang cho mỗi bài SGK

## Dùng thử với Toán 6, Bài 23

1. Mở [Admin → Gắn học liệu vào Bài 23](https://brunoquoc.github.io/aura-study/classic-20261028/admin-direct.html#gan-bai-23). Bộ chọn đã vào Toán, Chương VI và Bài 23.
2. Tải PDF bài giảng rồi **Lưu PDF làm bản nháp**. Mở dòng bản nháp trong kho và bấm **Hiện cho học sinh**. Hoặc chọn **Tự tạo đề** trong cùng màn hình, giữ phạm vi Bài 23, chọn tối đa 5 câu để dùng ngân hàng hiện có, tạo nháp rồi hiện đề.
3. Mở [Học sinh → Toán 6, Bài 23](https://brunoquoc.github.io/aura-study/classic-20261028/student-direct.html#toan6-bai-23) trên cùng trình duyệt. Mục **Tài liệu và đề luyện của bài** nằm dưới bài giảng và kiểm tra nhanh. PDF có nút tải, đề có đáp án làm được ngay từ trang bài. Nút **Về bài SGK** mở lại đúng bài.
4. Với một tài liệu đã có trong **Kho đề & học liệu**, mở **Gắn hoặc đổi bài SGK** để chọn một bài. Gỡ khỏi bài chỉ gỡ liên kết, không xóa khỏi kho. PDF đã lưu trong Thư viện nguồn cũ có thể tải lại và nhập vào kho bằng luồng trên.

## Quy tắc

- Chỉ tài liệu đã hiện cho học sinh, có gắn đến đúng bài, mới vào mục bổ sung. Chọn cả môn hoặc cả chương không tự gắn xuống mọi bài.
- Khóa gắn bài gồm môn và mã bài cụ thể. Ví dụ Lịch sử Bài 1 và Địa lí Bài 1 không trùng nhau. Áp dụng cho các môn đang có. Tài liệu cũ không tự suy luận bài; Admin chọn một lần nếu muốn hiện ngay trong bài.
- PDF và đề lưu trên trình duyệt. Không thêm dữ liệu, tài khoản hay nội dung từ QLMS. Bài giảng sẵn có và minh họa trong bài giữ nguyên. Mục còn thiếu bài AURA vẫn giữ nhãn nguồn NXB. Luồng giao bài có hạn nộp không bị đổi.
- Nếu Admin vừa cập nhật ở tab khác, tải lại trang Học sinh để thấy thay đổi. Tài liệu ngoài và bản kho chưa nằm trong chức năng sao lưu cũ.

## Kiểm thử

`node tests/classic-lesson-resources-browser.cjs` với `playwright-core` và `CHROMIUM_BIN`. Kiểm tra trên kích thước điện thoại: bản nháp không hiện, PDF tải được, đề làm và quay lại đúng bài, bài bên cạnh không lẫn, đổi/gỡ liên kết không làm mất kho.

## Luồng Học và luyện đề trên trang học sinh

- Sau khi chọn hồ sơ, nút **Bắt đầu học [môn]** dùng bài chưa nộp có hạn gần nhất, không lấy mặc định Toán. Đề đã gắn bài mở đúng bài đó; đề chỉ gắn môn mở mục lục của môn. Không có bài đang chờ thì nút **Chọn môn học** mở mục lục lớp 6.
- Trang bài học nối **Học bài → Luyện nhanh → Đề & tài liệu**. Bài được giao đúng chủ đề hiện cùng đề luyện/PDF của bài. Một đề đang giao không có thêm nút luyện tự do ngay trong chính bài đó. Khi nộp xong học sinh có thể về đúng bài để ôn lại.
- Đề mới lưu liên kết bài SGK tại lúc giao. Đề cũ vẫn tôn trọng bài SGK được gắn trong kho nếu có; không tự suy tên bài từ tiêu đề đề thi. Chỉ dùng hồ sơ và học liệu đã lưu trên trình duyệt đang sử dụng.
