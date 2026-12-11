# Smoke test local — 11/12/2026

Ghi lại các quan sát trong phiên kiểm tra của agent chính ở chat này. Ngày ghi nhận theo múi giờ Asia/Saigon.

## Môi trường

- Windows, trình duyệt IAB dùng Chromium 158.
- Site tĩnh tại `http://127.0.0.1:8765`, không chạy backend.
- Chiều cao viewport 900 CSS px. Ma trận bốn kích thước dưới đây áp dụng cho trang chủ; các hành trình bên dưới được kiểm tra ở chiều rộng 390 px.
- Dữ liệu nhập và lần trải Tarot là dữ liệu thử nghiệm local.

## Kích thước và vùng chạm

| Viewport, CSS px | clientWidth | scrollWidth | Kết quả trang chủ |
| --- | ---: | ---: | --- |
| 375 × 900 | 360 | 360 | Không tràn ngang |
| 390 × 900 | 375 | 375 | Không tràn ngang |
| 768 × 900 | 753 | 753 | Không tràn ngang |
| 1280 × 900 | 1265 | 1265 | Không tràn ngang |

Các nút chính đã đo cao 48 px; nút phụ và các nút header đã đo cao 44 px. Ở 390 px, các vùng kết quả đã mở, bản đồ sao, hợp đôi, lịch và lịch sử Tarot đều không tràn ngang.

Kiểm tra bổ sung ở origin tĩnh `http://127.0.0.1:8766`: bản đồ sao, hợp đôi, thần số học với kết quả `1990-06-15`, lịch với ngày `1900-01-01`, và lịch sử Tarot trống đều có `scrollWidth == clientWidth` ở 375/768/1280 × 900 (15 lượt). Origin này có chèn probe hiệu năng ở trang chủ; năm trang công cụ được phục vụ nguyên bản. Chưa lặp mọi tương tác/kết quả ở cả bốn kích thước.

## Các hành trình đã quan sát trên trình duyệt

| Hành trình | Thao tác và kết quả |
| --- | --- |
| Trang chủ → lá số | Nhập ngày sinh `15/06/1990`, mở lá số: ngày được điền sẵn và lá số được tính. |
| Trang chủ → bản đồ sao | Mở bản đồ sao từ ngày sinh trên: URL có `gio-uoc=1`; kết quả ghi rõ giờ sinh đang được ước tính theo giữa canh giờ. |
| Trang chủ → thần số học | URL có `#ngay=1990-06-15`; ngày được điền sẵn và kết quả số chủ đạo là **4**. |
| Bản đồ sao: giờ DST sai rồi sửa lại | Chọn New York, `10/03/2024 02:30`: có lỗi tiếng Việt tại form và kết quả bị ẩn. Sửa thành `03:30`: tính lại thành công, kết quả ghi `UTC-4`. |
| Hợp đôi: giờ DST sai rồi sửa lại | Người A dùng cùng thời điểm New York không tồn tại ở trên: báo lỗi và không giữ kết quả cũ. Sau khi sửa giờ hợp lệ, tính thành công; kết quả của A ghi `UTC-4`, B ghi `UTC+7`. |
| Lịch: hash sai rồi sửa ngày | Mở `#ngay=2026-13-01`: lịch trở về hôm nay `11/12/2026`, có thông báo ngày trong liên kết không hợp lệ. Chọn `1900-01-01`: lịch hiển thị ngày hợp lệ và thông báo lỗi được xóa. |
| Tarot: trải một lá → lưu → xem lại | Chọn kiểu `1la`, xáo, chọn, lật và lưu. Lần thử có câu hỏi “Kiểm thử lưu lịch sử local”, kết quả **2 Tiền ngược**. Hiện trạng thái “Đã lưu”; lịch sử có một bản ghi; “Xem lại” khớp kết quả đã lưu. |

Phiên trình duyệt chỉ kiểm tra lưu và xem lại Tarot, không thực hiện xóa bản ghi.

## Drawer mobile và focus

- Khi mở drawer, cây accessibility chỉ còn vùng menu; phần nền có trạng thái `inert`.
- Shift+Tab từ đầu vùng menu chuyển tới mục cuối “Kiến thức”.
- Escape đóng drawer và trả focus về nút mở menu.
- Mở drawer ở 390 px rồi đổi sang 1280 px: drawer đóng, focus về thương hiệu, không còn phần tử `inert`, role modal được gỡ. Hành vi trả focus đã được kiểm tra lại sau bản sửa dùng `requestAnimationFrame`.

## Bằng chứng tự động bổ sung

Các trường hợp sau dùng Node/VM, không phải thao tác với trình duyệt thật trong phiên smoke này:

| Tệp kiểm tra | Phạm vi |
| --- | --- |
| `Tarot/backend/test/frontend.test.js` | Lịch sử trộn bản ghi tốt/hỏng, JSON sai, storage bị chặn đọc, quota hoặc ghi bị từ chối; dữ liệu cũ được giữ khi thao tác ghi thất bại. |
| `xemngay/backend/test/frontend.test.js` | Hash tháng/ngày không tồn tại, năm không nhuận và ngoài khoảng hỗ trợ; ngày biên 1900/2100; năm sinh, múi giờ và sửa lại ngày hợp lệ. |
| `tuvivietnam/backend/test/frontend.test.js` | Trợ lý khi không có backend hoặc tính dự phòng lỗi vẫn mở lại nút Hỏi và dọn timer; xóa thông tin hồ sơ; hồ sơ tra cứu hiển thị độc lập; trang chủ không ghi đè hồ sơ khi ngày sai. |
| `numerology/backend/test/frontend.test.js` | Đổi cách tính năm cá nhân cập nhật đồng thời các thẻ chỉ số và phần chu kỳ, giữ tên và trường phái đã chọn. |
| `tuvivietnam/backend/test/menu.test.js` | Focus dropdown, modal/inert, Escape, chạm nền, đổi breakpoint và thao tác chạm không tự focus nút mở. |

## Phần chưa nghiệm thu

- Chưa có kiểm tra bằng VoiceOver, TalkBack hoặc screen reader thực. Quan sát cây accessibility và `inert` ở trên chỉ ghi nhận trạng thái DOM/AX.
- Chặn localStorage/quota được kiểm tra bằng VM; chưa bật các điều kiện này trong trình duyệt thật.
- Các hành trình công cụ chưa được chạy lại đầy đủ trên cả bốn kích thước; ma trận trang chủ và 15 kiểm tra bố cục bổ sung không thay việc thử mọi trạng thái/kết quả ở mọi kích thước.
- Phiên này dùng site local không có backend; không xác nhận hành vi hay trạng thái triển khai của URL production.
