# Kế hoạch sửa lỗi và cải tiến SpiritualVN

Ngày lập: 11/12/2026. Phạm vi: repository nakame9/Spiritual tại D:/repogithub/spiritualvn.

## Trạng thái triển khai local — cập nhật 11/12/2026

Mã T01–T12 đã triển khai tại local và giữ các bản sửa có trước kế hoạch. Kết quả `npm test` ở gốc: **120/120 pass** — Tử vi 65, Tarot 17, Zodiac 16, Numerology 12, Xem ngày 10. Nguồn sinh menu khớp **46 trang**, thư viện khớp **16 bài**.

| Việc | Trạng thái hiện tại và phần còn chờ |
| --- | --- |
| T01 | Đã tách `design.md` và `docs/design-solstice-history.md`, thêm quy định LF. Checkout Windows mới tại `16daa5e` sạch, không trùng tên, generator 46/16 khớp và 51 HTML/XML dùng LF; hosted Windows/Linux cũng xanh. |
| T02 | Đã tái hiện cổng 6667: HTTP trả 200 nhưng Fetch báo bad port. Test API dùng `node:http`, giữ `listen(0)` và log URL/Node; fixture ép cổng 6667 xanh 3/3. |
| T03 | Workflow Windows/Linux × Node 24/26 xanh cả 4 cấu hình tại `16daa5e`, quyền chỉ đọc, `npm ci` năm backend và `npm test`; chưa chạy nhánh cố tình lỗi để kiểm tra fail-path hosted. |
| T04–T06 | Đã có rollback RAM tại chỗ khi lỗi kho, boolean `khoa` nghiêm ngặt, limiter bị chặn bộ nhớ mỗi IP và từ chối cấu hình giới hạn sai; có kiểm tra hồi quy đỏ trước/xanh sau. |
| T07 | Đã có proxy allowlist IP/CIDR, mặc định không tin header, chặn IPv6 mapped mở rộng thành toàn IPv4; kiểm tra IP/HTTPS/cookie và giới hạn login/AI xanh. Production chỉ dùng GitHub Pages, không có backend nên topology production **N/A**. |
| T08–T11 | Đã xử lý giờ DST không tồn tại ở engine/API/UI, chọn lần xuất hiện sớm nhất cho giờ lặp và trả offset, kiểm tra ngày từ URL lịch, cứu bản ghi Tarot tốt và báo lỗi storage. Node/VM và các luồng trình duyệt liên quan đã kiểm tra. |
| T12 | Drawer có semantics/inert, kiểm tra DOM/AX, trap Tab, Escape và đổi breakpoint trả focus; chưa có screen reader thực tế để nghiệm thu VoiceOver/TalkBack. |
| T13 | Đã smoke các luồng và trang/viewport nêu dưới, có trong `tasks/smoke.md`. Chưa coi mọi trang/trạng thái, vùng chạm hoặc storage bị chặn trên trình duyệt thật là đã nghiệm thu. |
| T14 | Đã đo baseline engine Node và trình duyệt local trong `tasks/performance.md`; còn theo dõi cold CLS. Chưa chốt tối ưu, không thêm cache/worker hoặc đổi thuật toán. |
| T15 | Mã nguồn có các commit `2b2e460`, `34b7369`, `16daa5e`, đã push nhánh riêng và mở PR nháp #1; bằng chứng/rollback trong `tasks/release.md`. Chưa merge/publish `main`. |

Trình duyệt local đã xác nhận:

- Trang chủ ở 1280/768/390/375 px không tràn ngang; luồng mobile sang lá số, bản đồ sao và thần số học giữ cùng ngày sinh.
- Bản đồ sao/hợp đôi ở trạng thái biểu mẫu, thần số học có kết quả ngày sinh 15/06/1990, lịch với 01/01/1900 và lịch sử Tarot rỗng ở origin mới: 15/15 kiểm tra tại 375/768/1280 px, cao 900 px đều có scrollWidth bằng clientWidth 360/753/1265. Các kiểm tra kết quả 390 px trước đó cũng xanh.
- Bản đồ sao và hợp đôi báo lỗi DST, sửa lại giờ hợp lệ rồi tính được; URL lịch sai quay về hôm nay, trường hợp năm 1900 tính đúng và xóa thông báo lỗi; Tarot lưu lịch sử và xem lại được.
- Accessibility tree loại nền inert khỏi drawer đang mở; trap Tab, Escape và chuyển breakpoint trả focus về brand đã kiểm tra. Đây là bằng chứng DOM/AX, không thay nghiệm thu bằng screen reader thực tế.

Baseline PerformanceObserver trên trình duyệt local đã có số đo LCP 84–564 ms, CLS warm 0. Một lần mobile đầu tiên có CLS 0.119, kiểm tra lại 0.027/warm 0; cold CLS vẫn cần đối chiếu thêm. Chưa tối ưu thuật toán từ các số đo này.

GitHub Pages đã xác nhận lấy nguồn từ `main`. Nhánh tính năng/draft PR phục vụ review không được coi là bản sửa đã lên URL production. Checklist chi tiết và các mục còn mở nằm trong [todo.md](todo.md); bằng chứng smoke, hiệu năng và đóng gói do các tài liệu nghiệm thu tương ứng ghi nhận.

## Kế hoạch và bằng chứng ban đầu — baseline 11/12/2026, trước triển khai

Phần dưới giữ nguyên nhận định và quyết định tại thời điểm lập kế hoạch để đối chiếu lịch sử. Các câu “chưa sửa”, số lượng test cũ hoặc câu hỏi production trong phần này không phải trạng thái hiện tại; trạng thái cập nhật nằm ở trên và trong todo.md.

### Trạng thái hiện tại

- Đã sửa ở local: trợ lý bị khóa khi lỗi, chỉ số thần số học không đồng bộ, lịch âm năm 1900, dữ liệu hồ sơ đã xóa xuất hiện lại, hồ sơ tra cứu bị ẩn và thiếu đợt nghịch hành dài.
- Đã cải tiến: không ghi đè hồ sơ bằng ngày sai; ẩn kết quả cũ khi đổi đầu vào; giữ focus bàn phím trong menu; ghi rõ giờ ước tính khi mở bản đồ sao từ trang chủ.
- Lần kiểm tra gần nhất: 96/96 test pass, menu khớp 46 trang, thư viện khớp 16 bài; các luồng đã sửa đã được kiểm tra trên trình duyệt local.
- Các thay đổi chưa commit/push/deploy. Không ghi đè hoặc loại bỏ các thay đổi này khi triển khai kế hoạch.
- DESIGN.md có diff do repository chứa đồng thời DESIGN.md và design.md trên filesystem Windows. Xử lý riêng ở T01, không gộp nhầm vào bản sửa nghiệp vụ.

Lượt lập kế hoạch chỉ bổ sung tài liệu này và todo.md, không sửa thêm mã ứng dụng.

### Nguyên tắc triển khai

- Giữ HTML/CSS/JavaScript thuần và module UMD dùng chung giữa trình duyệt và Node.
- Dùng stdlib và dependency đã có; không đổi framework, thêm tài khoản người dùng trên server, Redis hoặc cơ sở dữ liệu khi chưa có nhu cầu đã xác nhận.
- Giữ hồ sơ, yêu thích và lịch sử trong trình duyệt theo PRODUCT.md. Không tự đồng bộ hai khóa hồ sơ hoặc gửi thêm dữ liệu cá nhân.
- Mỗi lỗi có kiểm tra hồi quy nhỏ thất bại trước sửa và chạy xanh sau sửa. Kiểm tra DOM thật cho hành vi mà mock VM không phản ánh được.
- Sửa nguồn sinh menu/bài viết rồi sinh lại đầu ra; không sửa tay hàng loạt HTML sinh tự động.
- Kho JSON tiếp tục phục vụ một tiến trình theo tài liệu hiện tại. Kế hoạch bổ sung tính nhất quán khi lỗi, không thay hệ lưu trữ.

### Phân loại bằng chứng

P1: ưu tiên cao vì có nguy cơ sai trạng thái dữ liệu hoặc ảnh hưởng bảo vệ backend.
P2: lỗi tính đúng, khả năng truy cập hoặc độ ổn định cần sửa.
P3: tối ưu sau khi có số đo.

| Việc | Mức | Bằng chứng và trạng thái |
| --- | --- | --- |
| T01: checkout Windows | P1 về quy trình | Đã gặp cảnh báo trùng DESIGN.md/design.md; CRLF làm kiểm tra menu/bài viết báo lệch. Chưa có .gitattributes. |
| T02: test API chập chờn | P2 | Đã gặp fetch failed / bad port trong test Zodiac. Chưa ghi lại cổng thực tế, chưa kết luận nguyên nhân chỉ từ listen(0). |
| T03: CI | P1 về quy trình | Chưa có workflow được theo dõi trong .github/workflows. |
| T04: kho RAM và file | P1 | lib/kho.js:25 sửa RAM trước khi ghi. Kiểm tra bộ nhớ với ENOSPC cho thấy thay đổi thất bại vẫn còn và có thể được lưu ở lần sau. |
| T05: khóa admin sai kiểu | P2 | quan-tri.js:125 kiểm tra boolean nghiêm ngặt nhưng dòng 131 ép truthy. Payload khoa:"false" vượt bảo vệ và có thể khóa admin cuối. Cần quyền admin để gọi API này. |
| T06: bộ nhớ AI limiter | P2 | server.js:136–139 thêm timestamp trước khi chặn. Kiểm tra 1.000 lượt một IP giữ cả 1.000 timestamp dù 980 lượt bị từ chối. |
| T07: ranh giới proxy | P1 có điều kiện | server.js:24 tin một proxy mặc định. Đổi X-Forwarded-For có thể đổi req.ip nếu Node nhận request trực tiếp. Topology production chưa được xác minh. |
| T08–T09: giờ DST | P2 | thien-van.js:56–60 nhận 10/03/2024 02:30 tại New York, nhưng UTC đổi ngược thành 01:30. Chưa chặn giờ địa phương không tồn tại. |
| T10: ngày từ URL lịch | P2 | trang-xem-ngay.js:114 chỉ so ngày trong tháng; hash ngay=2026-13-01 lọt validation. |
| T11: lịch sử Tarot | P2 | lich-su.js:39–41 đọc c.id khi c=null; một bản ghi hỏng khiến toàn bộ kết quả đọc lịch sử thành mảng rỗng. |
| T12: drawer mobile | P2 | Có trap Tab và khóa cuộn nhưng chưa có semantics modal hoặc loại nền khỏi accessibility tree. Cần kiểm tra screen reader thật. |
| T13–T14: mobile, hiệu năng | P2/P3 | Chưa có baseline đa thiết bị và số đo hiệu năng. Không coi bố cục hoặc tốc độ là lỗi trước khi đo. |

Những lỗi backend ở T04–T07 không chạy trên GitHub Pages thuần tĩnh. Ưu tiên chúng ngay nếu bật backend quản trị hoặc AI; không tuyên bố website production đang bị khai thác.

### Các đợt thực hiện

#### Đợt 1: kiểm thử đáng tin cậy và bảo vệ dữ liệu

- T01: chốt tài liệu thiết kế hiện hành và LF cho file sinh tự động.
- T02: khoanh vùng lỗi test API, bổ sung chẩn đoán trước khi chọn cách sửa.
- T03: CI Windows/Linux chạy đúng lệnh hiện có.
- T04: hoàn tác trạng thái kho khi callback hoặc ghi file thất bại.
- T05: kiểm tra kiểu boolean tại API quản trị.

T01 và T04 có thể làm song song. T03 phụ thuộc T01; T02 không được dùng làm lý do tắt hoặc bỏ qua test API.
Checkpoint: clone mới không sinh diff giả; toàn bộ test hiện có và test hồi quy chạy xanh; lỗi ghi kho không để lại thay đổi thất bại.

#### Đợt 2: đầu vào và kết quả nhất quán

- T06 rồi T07: giới hạn bộ nhớ AI limiter và chốt cấu hình proxy đáng tin.
- T08 rồi T09: chặn giờ DST không tồn tại trong engine/API, sau đó hiển thị lỗi đúng trên giao diện.
- T10: kiểm tra đầy đủ ngày nhận từ URL của lịch.
- T11: giữ lại các bản ghi Tarot hợp lệ khi có dữ liệu hỏng.

T06–T07 dùng chung server.js nên làm tuần tự. Nhánh DST, lịch và Tarot có thể làm song song.
Checkpoint: dữ liệu sai bị từ chối rõ ràng; dữ liệu hợp lệ và kết quả chuẩn cũ không đổi; không mất lịch sử hợp lệ.

#### Đợt 3: trải nghiệm mobile và hiệu năng có số đo

- T12: hoàn thiện drawer với semantics và cơ chế nền không tương tác.
- T13: kiểm tra các hành trình chính trên mobile/desktop và khi storage hoặc backend không dùng được.
- T14: đo tải trang, thời gian tính và phản hồi thao tác; chỉ tối ưu nút thắt được chứng minh.

Checkpoint: điều hướng bằng bàn phím và screen reader đúng; không tràn ngang trên các kích thước kiểm tra; ghi rõ số đo trước/sau nếu tối ưu.

#### Đợt 4: phát hành từng gói nhỏ

T15 áp dụng cho từng gói đã nghiệm thu, không phải đợi hoàn thành toàn bộ roadmap:

- R0: đóng gói sáu bản sửa và các cải tiến local hiện có sau khi giải quyết checkout/CI và smoke test.
- R1: các bản sửa backend hoặc tính đúng mới, chia PR theo lỗi.
- R2: các cải tiến accessibility/mobile và tối ưu đã có số đo.

Push vào nhánh có thể kích hoạt GitHub Pages. Kế hoạch không tự cấp phép merge hoặc publish; chỉ thực hiện bước phát hành khi người dùng yêu cầu.

### Tiêu chuẩn hoàn thành chung

1. Có input tái hiện, kết quả mong đợi và kiểm tra hồi quy phù hợp.
2. Test phần bị ảnh hưởng chạy xanh; trước khi phát hành chạy npm test ở gốc, không giảm độ phủ bằng skip hoặc retry che lỗi.
3. Không thay dependency/lockfile nếu không cần. Không có thay đổi ngoài phạm vi trong diff.
4. Giao diện được kiểm tra trên trình duyệt khi có thay đổi hành vi DOM, focus hoặc lưu trữ.
5. Ghi rõ lỗi còn mở, điều kiện triển khai và cách rollback theo commit.

Dự án không có lệnh build chung; dùng kiểm tra menu, bài viết và npm test theo package.json.

### Những việc chưa đưa vào triển khai mặc định

- Hợp nhất hồ sơ giữa mọi công cụ: cần chốt hành vi chọn hồ sơ và xử lý âm/dương, nơi sinh, giờ thiếu; không tự ghi đè các khóa hiện có.
- Đổi giao diện toàn bộ hoặc đổi framework: chưa có bằng chứng cần thiết.
- Chuyển JSON sang SQL/Redis, thêm worker/cache: chỉ cân nhắc khi đo được giới hạn hoặc cần nhiều tiến trình.
- Đổi quy tắc huyền học hoặc công thức chấm điểm: cần đặc tả, nguồn đối chiếu và ví dụ nghiệm thu riêng.

### Điểm cần chốt trong lúc triển khai

- Production có chạy backend không, Node nằm sau proxy nào và cổng Node có nhận truy cập trực tiếp không? Đây là điều kiện để hoàn tất T07.
- Giờ DST bị lặp: đề xuất chọn lần xuất hiện đầu tiên và hiển thị UTC offset rõ ràng; không tự thêm bộ chọn phức tạp trước khi cần.
- Chốt phiên bản Node hỗ trợ cho CI và ghi thống nhất trong README/engines.
- Với T14, nếu số đo không cho thấy nút thắt thì chỉ lưu baseline, không thêm tầng tối ưu.

### Tài liệu đối chiếu

- T01 dùng thuộc tính eol của Git để quy định xuống dòng tại checkout: [Git gitattributes](https://git-scm.com/docs/gitattributes).
- T03 dùng workflow Node.js và lệnh test sẵn có: [GitHub Actions: building and testing Node.js](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs).
- T12 ưu tiên cơ chế native để loại vùng nền khỏi focus và accessibility tree khi phù hợp: [MDN: inert](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert).

Checklist triển khai chi tiết nằm trong tasks/todo.md.
