# Baseline hiệu năng trang chủ

Đo local lúc 11:38:51 ngày 11/12/2026 (Asia/Saigon), Node v24.22.0, Windows x64.

## Engine Node — đã đo

Lặp lại từ thư mục repo:

```sh
node tasks/perf-engine.cjs
```

Hàm thực tế là `TongHop.duDoan`, dùng fixture từ `tuvivietnam/backend/test/tong-hop.test.js`: nam, sinh dương lịch 15/08/1990, giờ 5 (Thìn), nơi sinh mặc định Hà Nội; ngày xét cố định 24/10/2026. Mỗi lượt trả đủ ngày, tuần, tháng, năm.

Timer dùng `node:perf_hooks`. Cold chạy 10 tiến trình Node mới, đo từ trước khi `require` engine đến sau lượt tính đầu tiên; thời gian khởi động tiến trình nằm ngoài timer và cache file của hệ điều hành không được xóa. Warm nạp engine một lần, chạy một lượt khởi động ngoài phần đo rồi đo 100 lượt liên tiếp. SHA-256 được tính ngoài timer. Median lấy trung bình hai mẫu giữa; p95 dùng nearest-rank.

| Kịch bản | Số mẫu | Min (ms) | Median (ms) | p95 (ms) | Max (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cold, tiến trình mới | 10 | 356.91 | 371.42 | 494.53 | 494.53 |
| Warm, cùng tiến trình | 100 | 199.99 | 215.32 | 275.97 | 311.48 |

Cả 111 kết quả, gồm lượt khởi động, có cùng SHA-256:

```text
16d9ecc80a73bb941339532e4d81172c87f2e911397c4b8366491e37436d8825
```

Script còn kiểm tra Canh Ngọ, cung Sư Tử và số chủ đạo 6. Chưa thay đổi thuật toán hoặc thêm cache/worker. Các số trên là baseline của engine trên máy này; quyết định tối ưu giao diện cần thêm đo trình duyệt cùng kịch bản.

## Trình duyệt — đã đo local

Ngày 11/12/2026, ChatGPT in-app browser, Chromium 158 trên Windows, không throttle CPU/mạng. Chạy `python tasks/perf-browser.py`, mở `http://localhost:8766/tuvivietnam/frontend/?profile=0` hoặc `?profile=1`. Server chỉ bind loopback, đọc trang chủ thật và chèn probe vào phản hồi; không sửa HTML production. Hồ sơ giả 15/08/1990 nằm ở origin thử riêng.

Probe dùng PerformanceObserver cho LCP và CLS theo session window 1/5 giây; kết quả JSON nằm trong `#perf-metrics` ẩn. Thời gian thao tác tính từ capture event đến hai requestAnimationFrame, gồm tính và render, **không phải INP**. Đo sau khi LCP khác null và trước thao tác đầu; thời gian load là Navigation Timing. Không có Chrome trace file vì công cụ DevTools không tìm thấy Chrome và native inspection không hoạt động; đây là đo bằng API của trình duyệt.

| Kịch bản | Viewport | DCL (ms) | Load (ms) | LCP (ms) | CLS |
| --- | --- | ---: | ---: | ---: | ---: |
| Lần đầu origin localhost, chưa có hồ sơ | 1280×720 | 453.1 | 458.9 | 324 | 0.0622 |
| Reload, chưa có hồ sơ | 1280×720 | 85.9 | 89.8 | 84 | 0 |
| Có hồ sơ, assets đã dùng | 1280×720 | 340.2 | 343.8 | 344 | 0 |
| Lần đầu sau đổi viewport, có hồ sơ | 390×900 | 568.5 | 574.0 | 564 | 0.1190 |
| Reload mobile, có hồ sơ | 390×900 | 362.8 | 370.5 | 388 | 0 |
| Mobile, chưa có hồ sơ, assets đã dùng | 390×900 | 58.3 | 65.8 | 84 | 0 |
| Kiểm tra lại mobile ở origin 127.0.0.1 | 390×900 | 783.6 | 789.0 | 360 | 0.0273 |
| Reload kiểm tra lại | 390×900 | 344.5 | 347.7 | 344 | 0 |

Lần đầu origin mới chưa có HTTP cache của origin đó; không xóa cache hệ điều hành hoặc browser toàn cục. Các lần còn lại dùng cache sẵn có. Mỗi dòng là một mẫu chẩn đoán, không phải phân vị người dùng thực hoặc kết quả mạng 4G. Hai origin cùng phục vụ một mã nguồn.

| Thao tác | Desktop (ms) | Mobile (ms) |
| --- | ---: | ---: |
| Tính tổng quan, nhập ngày vào biểu mẫu trống | 315.2 | — |
| Tính tổng quan, có hồ sơ lưu | 234.6 | 271.8 |
| Chuyển sang Tuần này, đã có kết quả | 9.2 | 10.8 |

Ngày xét của browser là 11/12/2026 theo đồng hồ trang; benchmark Node cố định ngày khác nên không so trực tiếp hai nhóm số. Hồ sơ lưu chỉ điền biểu mẫu, không tự tính tổng quan khi tải.

Chưa đổi thuật toán, thêm cache/worker hoặc preload font. **T14 còn theo dõi CLS lần tải đầu mobile:** một mẫu 0.1190, lần kiểm lại 0.0273, reload bằng 0; shift sources ghi nhận `lede`, `hero-nut`, `lap-nhanh`, có thể liên quan font/layout lúc đầu nhưng chưa đủ bằng chứng kết luận nguyên nhân. Cần đo cold cache có kiểm soát trên thiết bị thật trước khi sửa CSS/font. Baseline này không phải chứng nhận hiệu năng production.
