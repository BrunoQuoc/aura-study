# AURA Study Classic: Độ phủ bài giảng lớp 6

Đối chiếu theo những bài/đơn vị có số trong SGK của 8 môn đã có trên AURA. Liên kết sách trỏ tới vị trí đọc của NXB, không lưu trữ trang sách. AURA biên soạn lời giảng, ví dụ và câu luyện riêng.

| Môn | Bài/đơn vị có số | Đã có bài AURA |
| --- | ---: | ---: |
| Toán | 43 | 43 |
| Ngữ văn | 10 | 10 |
| Tiếng Anh | 12 | 12 |
| Khoa học tự nhiên | 55 | 55 |
| Lịch sử và Địa lí | 50 | 50 |
| Giáo dục công dân | 12 | 12 |
| Tin học | 17 | 17 |
| Công nghệ | 14 | 14 |
| **Tổng** | **213** | **213** |

## Có gì mới

- **88 bài mới**, gồm 47 bài Khoa học tự nhiên (Bài 9–55), 16 bài Lịch sử (Bài 5–20) và 25 bài Địa lí (Bài 6–30).
- Mỗi bài mới có mục tiêu, phần giải thích, hai ví dụ và hai câu trắc nghiệm có lời giải. Môn Khoa học tự nhiên có bài thực hành dạng đọc hình minh họa hoặc phân tích số liệu khi phù hợp để học an toàn tại nhà; không thay thế tiết thực hành có giáo viên.
- Từ Học sinh, vào **Học theo SGK** để chọn môn, chương/chủ đề và bài. Mọi trang bài đánh số có khu **Tài liệu và đề luyện của bài**. PDF hoặc đề trong khu này chỉ hiện khi Admin gắn đúng bài và công bố trên cùng trình duyệt. Bài luyện mới cũng vào ngân hàng câu hỏi AURA.
- Đề tự tạo từ ngân hàng mới có thể đưa học sinh về bài cụ thể để ôn câu sai. Không thay đổi giao diện Classic, tài khoản, kho dữ liệu cũ hay luồng giao bài có hạn nộp.

## Ranh giới

213 là số bài hoặc đơn vị đánh số trong 8 môn đang có, không phải tất cả các môn hay mọi tiết nhỏ của lớp 6. Có thêm 10 mục ôn tập dẫn tới NXB ngoài 213 mục kể trên. Ngữ văn và Tiếng Anh được biên soạn theo bài/Unit; chưa biên soạn riêng mọi phần đọc, viết, giao tiếp hoặc audio. Chưa bổ sung nội dung môn mới như Mĩ thuật hoặc Giáo dục thể chất.

## Kiểm thử

- `node tests/classic-grade6-content.mjs`: đối chiếu mã, trang và độ phủ từng bài.
- `node tests/classic-grade6-program-browser.cjs`: kiểm tra menu theo chương, nguồn sách và trang học trên màn hình nhỏ (Playwright Core + Chromium).
