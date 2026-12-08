# AURA STUDY — phục hồi nền tảng trước khi dựng lại toàn bộ

- Repo và đầu mối: `BrunoQuoc/aura-study`, [Issue #46](https://github.com/BrunoQuoc/aura-study/issues/46).
- Mốc bản đang chạy: `7b743b5bd57eb7192744f63bc3889c6dcfbab4ed`; giữ Admin V3, Student V6 và link xem ngay. Không dùng README cũ làm bằng chứng hệ thống không có xác thực.
- Phạm vi lượt này: mã ứng viên B0 và kiểm thử tổng hợp, không kết nối giao diện, không sửa dữ liệu, không gọi Supabase, không xuất/chép lịch sử thật, không triển khai production. V7 (#45), tự động hóa Drive và chấm chính thức vẫn giữ nguyên.

| Mảng | Giữ | Việc phải nghiệm thu trước phát hành |
|---|---|---|
| B0: sao lưu và khôi phục | Lịch sử, bài nháp, mốc reset, dữ liệu nguồn | Tách một học sinh, thử khôi phục trên bản sao và xác nhận khả năng quay lại trước khi cho phép ghi |
| B1: dữ liệu học | Đăng nhập học sinh hiện có; khách chỉ xem mẫu | Hai học sinh × hai tab, đăng xuất, reload, offline, đăng nhập lại; không lẫn hoặc mất bài |
| B2: học liệu và điểm | Toán, Văn, Anh và quy tắc phân kỳ theo nguồn | Không mất hình; thiếu hình/đáp án thì không chấm tự động; nộp lại không ghi trùng |
| B3: vòng học hằng ngày | Admin và Student hiện có | Admin giao một chủ đề Toán 6 đã xác minh; Student học/nộp/tiếp tục; Admin chỉ xem đúng kết quả |
| B4: hệ thống đầy đủ | INBOX, Drive, bài học, ôn thi, luyện nhanh, sổ lỗi, hành trình/báo cáo | Đối chiếu từng mục với ma trận 153 yêu cầu bản gốc; giữ nguyên mục chưa có nguồn hoặc chưa qua kiểm định |

## Kết quả lần đầu
- Bộ kiểm thử Node trên đúng mốc đang chạy: 182/183 đạt. Lỗi có sẵn ở kiểm thử kết nối mục nguồn Drive trên HTML Admin (`auraDriveSourceInbox()`); không coi toàn bộ hệ thống đã đạt.
- Sao lưu cũ gom nhiều nhóm khóa tổng quát từ cùng trình duyệt và không có bước chọn tài khoản cho bản backup. Mã ứng viên chỉ trích snapshot theo ID học sinh chỉ định, lọc các khóa dữ liệu được nhận diện và cho xem trước khôi phục đúng ID. Không gắn vào UI; chưa thể dùng để thay backup hiện hành.
- Sáu ca với dữ liệu tổng hợp đạt: giữ bài nháp, lịch sử và mốc reset; loại khóa xác thực giả; khôi phục xem trước không sửa nguồn; chặn nhầm học sinh, nguồn không định danh hoặc lỗi và khóa không hợp lệ.
- Mã ứng viên không cung cấp bằng chứng cho khôi phục production, toàn bộ key của bản cũ hay dữ liệu cloud. Phải đối chiếu thêm với từng nguồn dữ liệu hiện có trước khi nối vào ứng dụng.

## Kiểm thử trình duyệt thật
Chromium 143 headless trong Linux network namespace chỉ có loopback, browser context offline, fixture `file:` không gọi HTTP. Hai tab đã thử Web Locks và đọc lại dữ liệu IndexedDB sau reload; kiểm tra mã trích backup/khôi phục xem trước đúng ID, chặn ID khác. Đây là kiểm thử native của fixture, **không phải** lỗi logout/snapshot trong app đã được sửa hoặc nghiệm thu iPhone/iPad. Để lặp lại, cung cấp Chromium đã cài và Playwright Core 1.58.2, đặt `CHROMIUM_BIN` rồi chạy `unshare -Urn node tests/learner-backup-native.cjs`.

## B1 candidate — logout
Trên đúng mã Student V6, Chromium offline với phiên xác thực mô phỏng tái hiện lỗi: logout lưu nháp, xóa khóa phiên, rồi ghi đè snapshot bằng dữ liệu trống. Bản sửa ứng viên không chụp snapshot lần thứ hai. Kiểm thử native xác nhận nháp vẫn còn trong snapshot, không còn trong màn làm bài đã khóa và phiên Student đã đóng. Chưa nghiệm thu logout nhiều tab, đăng nhập lại với máy chủ thật hoặc đồng bộ.

## B1 candidate — hai tài khoản, hai tab
Chromium cách ly mạng tái hiện trên ứng viên trước đó: hồ sơ A còn mở một tab, B bắt đầu làm bài ở tab khác, thao tác ghi muộn và đăng xuất ở tab A làm mất bản nháp đang mở của B. Bản sửa khóa tab cũ khi đổi chủ của vùng làm việc, bỏ thao tác ghi/xóa đến muộn và không ghi đè snapshot của A. Kiểm thử mới xác nhận bản nháp A/B tách riêng, A mở lại được bản nháp của mình, tab B khóa khi không còn là phiên hiện hành. Xác thực dùng dữ liệu mô phỏng; chưa kiểm tra đăng nhập thật, các thao tác đồng thời, đồng bộ nhiều thiết bị hoặc các cách ghi dữ liệu khác.

## Luồng giao bài tối thiểu trong trình duyệt cách ly
Module ứng viên cho bộ Toán 6 rút gọn phân số, 10 câu mẫu với đáp án xác định theo ước chung lớn nhất. Dùng hồ sơ mô phỏng và IndexedDB riêng: giao đúng học sinh, không tính điểm khi thiếu câu, nộp hai lần đồng thời chỉ có một bản ghi, lần gửi lại giống hệt nhận lại giấy báo cũ, nội dung khác bị từ chối. Kiểm tra Admin sở hữu bài thấy đúng điểm 9/10 sau tải lại; học sinh khác không mở được bài, Admin khác không đọc kết quả.
Đây là thử nghiệm vòng dữ liệu, **không phải** phiên dùng trên giao diện Admin/Student hiện có, không chứng minh phân quyền máy chủ hay việc học sinh trên thiết bị khác có thể nhận bài. Chưa nối kho học liệu thật. Không coi B2/B3 đã hoàn thành.
