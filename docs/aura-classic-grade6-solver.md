# Gợi ý giải đề lớp 6 trong Classic

1. Quản trị → Thư viện → Nhập PDF bên ngoài. Chọn **Đề thi bên ngoài** hoặc **Bài kiểm tra bên ngoài**, chọn môn/chương/bài và tệp.
2. Khi chọn tệp PDF, **Gợi ý giải theo chương trình lớp 6** tự mở và đọc lớp chữ. Có thể bấm **Đọc PDF và gợi ý đáp án** để đọc lại, hoặc dán/gõ câu hỏi khi tệp là bản scan. Đề cần đánh số từ 1, có lựa chọn A–C hoặc A–D theo thứ tự. Đối chiếu đầu/trang, công thức và bố cục với PDF. Có thể xóa tiêu đề trước Câu 1 trong ô chữ.
3. AURA gợi ý nếu câu và lựa chọn khớp chính xác ngân hàng đang chọn, hoặc một số phép tính Toán 6 (phân số, số nguyên, thập phân, phần trăm, ƯCLN/BCNN). Không tạo đáp án khi có hình, dữ kiện thiếu, kết quả mơ hồ, hoặc câu nằm ngoài dạng đã hỗ trợ. Không OCR ảnh và không dùng AI bên ngoài. Quản trị có thể điền hoặc sửa lựa chọn.
4. Sau khi soát từng câu, chọn **Xác nhận và đăng đề** để có ngay trong Luyện đề. Nếu muốn lưu riêng, chọn **Dùng bộ đáp án đã kiểm tra** rồi **Lưu đề làm trên web**. Trang Học sinh hiện câu hỏi và lựa chọn, nộp/chấm trực tiếp; PDF gốc chỉ cần mở khi đối chiếu. Câu chưa chọn đủ hoặc đề bị sai số thứ tự không thể áp bộ đáp án. Có thể vẫn lưu PDF không đáp án để giao và chấm tay.
5. Hồ sơ & giao bài có lối tắt đến hồ sơ, giao bài và theo dõi điểm. Học sinh nộp bài; đề có khóa đáp án chấm tự động, đề không khóa chấm tay. Bài chấm tay có thể thêm nhận xét trong mục chờ chấm.

Đọc PDF tại chỗ, tối đa 15 MiB, 30 trang, 40.000 ký tự. Bản sao dữ liệu Classic vẫn trên cùng trình duyệt; không đổi cơ chế đăng nhập, đồng bộ hoặc ảnh minh họa.

## Giao ngay từ đề PDF

Trong Quản trị, mở **Đề & kiểm tra → Nhập đề PDF**. Chọn môn và tệp. Với đề có tiêu đề trước câu 1, có thể dùng **Bỏ phần trước Câu 1** sau khi kiểm tra phần đó không chứa dữ kiện cần thiết. AURA tự gợi ý một số dạng Toán 6, bao gồm tìm x dạng cộng/trừ; các câu chưa chắc để trống.

Soát nội dung, xác nhận đáp án, chọn hồ sơ và hạn nộp, rồi bấm **Xác nhận đáp án và giao bài**. Nếu chưa có hồ sơ, tạo ngay bên dưới câu hỏi, không cần nhập đề lại. Học sinh mở **Bài được giao**, nộp rồi xem điểm của hồ sơ ở **Kết quả**. Không cần đăng vào **Luyện đề**; nhánh đăng luyện hoặc lưu nháp vẫn dùng được riêng.

Các thao tác ở cùng hồ sơ trình duyệt. Không tự đọc PDF scan, không tự giải câu hỏi cần hình hoặc dữ kiện bị thiếu.

## Đề thi chuẩn hóa

- Giữ thứ tự và chuẩn hóa Câu 1:, Câu số 1:, A: và A. Đề có 3–4 lựa chọn với một đáp án; các câu bằng điểm trên thang 10.
- Cảnh báo khi thiếu/trùng số câu, lựa chọn không hợp lệ, ký tự đọc lỗi hoặc mục đáp án lẫn vào đề. Quản trị soát và sửa trước khi giao.
- Học sinh có phiếu làm bài: tổng số câu, số câu đã trả lời, nút đi đến câu. PDF gốc dùng để đối chiếu. Chưa tự chuyển đề scan, Word hay tự luận.

## Cách giải và kết quả

Các phép tính hỗ trợ được trình bày thành từng bước, ví dụ quy đồng phân số hoặc biến đổi để tìm x. Quản trị có thể bổ sung/sửa cách giải cho từng câu trước khi giao. Nếu sửa đáp án khác gợi ý, lời giải cũ không đi theo đáp án mới. Học sinh chỉ thấy cách giải sau khi nộp, cùng lựa chọn của mình và đáp án đúng.

Không tạo lời giải suy đoán khi thiếu dữ kiện hoặc ngoài dạng đang hỗ trợ.

## Bộ đọc PDF

- [Mozilla PDF.js 6.5.438](https://github.com/mozilla/pdf.js/releases/tag/v6.5.438), Apache-2.0. Hai tệp build tối giản không sửa, đối chiếu byte với gói npm chính thức trước khi đưa vào `classic-20261028/vendor/pdfjs-6.5.438`.
- Tải decoder và worker từ cùng web Classic, giữ `connect-src 'none'` và chỉ cho worker cùng nguồn ở Quản trị. Không bật PDF scripting, UI hiển thị hoặc OCR; chỉ lấy lớp văn bản. Không tải thêm phông hoặc WASM từ dịch vụ khác.
- Kiểm thử: `tests/classic-grade6-solver-browser.cjs` (PDF mẫu trong bộ thử, soát đáp án, xuất bản, giao bài và chấm). `tests/classic-homework-browser.cjs` kiểm tra luồng chấm tay và nhận xét.
