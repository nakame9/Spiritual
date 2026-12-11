# Checklist triển khai SpiritualVN

Ngày lập: 11/12/2026. Kế hoạch và bằng chứng: tasks/plan.md.
Cập nhật triển khai local ngày 11/12/2026: mã T01–T12 đã hoàn tất, giữ nguyên các bản sửa local trước đó. Dấu [x] chỉ phần đã có bằng chứng; kiểm chứng checkout/CI hosted và các nghiệm thu còn thiếu vẫn để mở.

- `npm test` ở gốc: **120/120 pass** — Tử vi 65, Tarot 17, Zodiac 16, Numerology 12, Xem ngày 10.
- Kiểm tra nguồn sinh: menu khớp **46 trang**, thư viện khớp **16 bài**.
- Production chỉ dùng GitHub Pages, nguồn xuất bản là nhánh `main`; không có backend production. T07 kiểm chứng topology production là **N/A**.
- Mã nguồn đã có các commit `2b2e460`, `34b7369`, `16daa5e`, đã push nhánh riêng và mở [PR nháp #1](https://github.com/nakame9/Spiritual/pull/1). [CI source](https://github.com/nakame9/Spiritual/actions/runs/48766483589) xanh cả 4 cấu hình. Chưa merge/xuất bản `main`.

## T01 — P1: checkout Windows và tài liệu thiết kế

- [x] Giữ một tài liệu thiết kế hiện hành có tên rõ ràng; chuyển phần lịch sử còn cần giữ sang tên khác hẳn, không xóa mù nội dung.
- [x] Quy định LF cho HTML/XML sinh tự động; cập nhật đường dẫn tài liệu liên quan.
- [x] Checkout Windows mới tại `16daa5e` không trùng tên, Git sạch; menu 46 trang/thư viện 16 bài khớp, 51 HTML/XML dùng LF.
- [x] Checkout Linux mới qua hosted CI: npm ci và npm test, gồm kiểm tra generator, xanh ở Node 24/26; Windows hosted cũng xanh.

Kiểm tra: node scripts/menu.js --kiem-tra; node scripts/bai-viet.js --kiem-tra; git status trên checkout mới.
Tệp đã sửa: .gitattributes, design.md, docs/design-solstice-history.md, README.md. Cỡ M. Phụ thuộc: không.

Trạng thái: đã tách tài liệu hiện hành/lịch sử, quy định LF; checkout Windows mới và hosted CI Windows/Linux đều xanh.

## T02 — P2: xác định lỗi test API bad port

- [x] Ghi URL/cổng thực tế và phiên bản Node khi fixture lỗi; tái hiện trên test Zodiac đã từng thất bại.
- [x] Chỉ sửa transport hoặc cách cấp cổng sau khi chứng minh nguyên nhân; giữ cổng động và không tắt bảo vệ của ứng dụng.
- [x] Có kiểm tra tái hiện lỗi trước sửa và chuỗi chạy test riêng ổn định sau sửa; nếu chưa tái hiện được, lưu chẩn đoán và ghi rõ trạng thái chưa kết luận.

Kiểm tra: node --test zodiac/backend/test/zodiac.test.js; lặp riêng fixture API, không lặp toàn bộ suite để che lỗi.
Tệp đã sửa: zodiac/backend/test/zodiac.test.js. Cỡ S. Phụ thuộc: không.

Bằng chứng: cổng kiểm soát 6667 trả HTTP 200 bằng node:http nhưng Fetch báo bad port; fixture API ép cổng 6667 chạy xanh 3/3 sau sửa. Giữ listen(0), ghi URL/Node và chỉ dùng HTTP stdlib trong test; không thay bảo vệ ứng dụng hoặc skip test.

## T03 — P1: CI chạy kiểm tra hiện có

- [x] Một workflow trên pull request chạy Windows/Linux với phiên bản Node đã chốt; quyền mặc định chỉ đọc nội dung repo.
- [x] Cài bằng npm ci theo lockfile của năm backend rồi chạy npm test ở gốc; không thêm bước build không tồn tại.
- [x] Workflow hosted chạy xanh cả Windows/Linux × Node 24/26, cài đủ năm backend và chạy toàn bộ test/generator.
- [ ] Chưa tạo nhánh cố tình lỗi để nghiệm thu failure path của hosted CI; workflow không dùng continue-on-error hoặc skip/retry.

Kiểm tra: workflow chạy xanh trên hai hệ điều hành; thử một thay đổi làm test thất bại trên nhánh thử.
Tệp đã sửa: .github/workflows/test.yml, README.md. Không sửa lockfile chỉ để cấu hình CI. Cỡ S. Phụ thuộc: T01; phối hợp T02.

Trạng thái: workflow Windows/Linux × Node 24/26 đã chạy xanh, quyền chỉ đọc và npm ci năm backend trước npm test. Còn bài kiểm tra fail-path nhân tạo trên hosted CI.

## T04 — P1: kho dữ liệu không giữ thay đổi đã báo thất bại

- [x] Lỗi callback, serialize, ghi hoặc rename giữ trạng thái RAM và file trước thao tác.
- [x] Lần ghi thành công tiếp theo không kéo theo thay đổi đã thất bại.
- [x] Giữ API kho.sua và cách dùng hiện có; lưu thành công, tạo kho mới và khởi động lại vẫn đúng.

Kiểm tra: thêm test lỗi ENOSPC/rename/callback bằng fs giả; node --test tuvivietnam/backend/test/kho.test.js; npm test --prefix tuvivietnam/backend.
Tệp dự kiến: tuvivietnam/backend/lib/kho.js, tuvivietnam/backend/test/kho.test.js. Cỡ S. Phụ thuộc: không.

## T05 — P2: API quản trị từ chối khoa sai kiểu

- [x] Nếu có trường khoa, chỉ nhận boolean; string, number, object và null trả 400 trước mọi thay đổi.
- [x] Không tự khóa/bỏ quyền của mình và luôn giữ ít nhất một admin hoạt động.
- [x] Boolean hợp lệ và các thay đổi tài khoản khác vẫn hoạt động; lỗi không làm mất phiên hoặc thay tài khoản.

Kiểm tra: node --test tuvivietnam/backend/test/admin.test.js, gồm payload khoa:"false", 1, {}, null, true và false.
Tệp dự kiến: tuvivietnam/backend/quan-tri.js, tuvivietnam/backend/test/admin.test.js. Cỡ S. Phụ thuộc: không.

### Checkpoint 1

- [x] T01/T03 chạy đúng trên checkout mới; các chẩn đoán T02 không bị biến thành skip test. Failure-path nhân tạo hosted được ghi riêng ở T03.
- [x] T04/T05 có kiểm tra thất bại trước sửa và thành công sau sửa.
- [x] Review diff và chạy npm test trước khi đóng gói gói phát hành tương ứng.

## T06 — P2: AI limiter có bộ nhớ bị chặn trên mỗi IP

- [x] Request bị từ chối không làm tăng số timestamp trong bucket; giữ tối đa số lượt được phép trong cửa sổ.
- [x] Lượt vượt giới hạn trả 429, hết cửa sổ được hỏi lại.
- [x] Kiểm tra cấu hình giới hạn hợp lệ và hành vi cũ cho người dùng bình thường.

Kiểm tra: test đồng hồ kiểm soát được và 1.000 lượt cùng IP; node --test tuvivietnam/backend/test/tra-cuu.test.js.
Tệp dự kiến: tuvivietnam/backend/server.js, tuvivietnam/backend/test/tra-cuu.test.js. Cỡ S. Phụ thuộc: không.

## T07 — P1 có điều kiện: ranh giới proxy đáng tin

- [x] Xác nhận production chỉ có GitHub Pages, không có backend: topology production N/A. Chế độ backend trực tiếp mặc định không tin X-Forwarded-For do client tự gửi.
- [x] Cấu hình proxy được tin rõ ràng; chỉ với cấu hình hợp lệ mới dùng IP/HTTPS từ proxy.
- [x] Giới hạn đăng nhập/AI và cookie Secure đúng trong cả chế độ trực tiếp và sau proxy; ghi hướng dẫn triển khai.

Kiểm tra: test request cùng socket nhưng đổi XFF; node --test tuvivietnam/backend/test/proxy.test.js tuvivietnam/backend/test/admin.test.js tuvivietnam/backend/test/tra-cuu.test.js.
Tệp dự kiến: tuvivietnam/backend/server.js, tuvivietnam/backend/test/proxy.test.js, các test quản trị/AI cần cập nhật, tuvivietnam/README.md. Cỡ M. Phụ thuộc: T06 để tránh sửa đồng thời server.js; nếu triển khai backend về sau phải kiểm chứng topology trước khi cấu hình production.

## T08 — P2: engine/API từ chối giờ DST không tồn tại

- [x] Chuyển giờ địa phương sang UTC rồi kiểm tra ngược; giờ bị bỏ qua do DST trả lỗi có nghĩa, không đổi âm thầm sang giờ khác.
- [x] Chốt và kiểm tra chính sách giờ bị lặp; trả UTC offset rõ ràng.
- [x] API trả 400 cho giờ sai; ngày thường, múi giờ Việt Nam và fixture thiên văn cũ giữ kết quả.

Kiểm tra: New York 10/03/2024 02:30 và 03:30; 03/11/2024 01:30; npm test --prefix zodiac/backend.
Tệp dự kiến: zodiac/frontend/js/thien-van.js, zodiac/backend/server.js, zodiac/backend/test/zodiac.test.js. Cỡ M. Phụ thuộc: không.

## T09 — P2: giao diện xử lý lỗi giờ DST

- [x] Bản đồ sao và hợp đôi báo lỗi tiếng Việt tại biểu mẫu khi giờ không tồn tại.
- [x] Không giữ kết quả cũ như thể tính thành công, không có lỗi JavaScript chưa bắt.
- [x] Sửa sang giờ hợp lệ cho phép tính lại; giữ trạng thái giờ ước tính và không rõ giờ đúng.

Kiểm tra: mở rộng zodiac/backend/test/frontend.test.js và kiểm tra hai luồng trên trình duyệt.
Tệp dự kiến: zodiac/frontend/js/trang-ban-do.js, zodiac/frontend/js/trang-hop-doi.js, zodiac/backend/test/frontend.test.js. Cỡ M. Phụ thuộc: T08.

## T10 — P2: lịch kiểm tra ngày từ URL

- [x] Hash tháng 00/13, ngày 00/32 và 29/02 không nhuận không được đưa vào engine như ngày hợp lệ.
- [x] Báo lỗi rõ và giữ lịch hôm nay khi hash sai.
- [x] Hash hợp lệ, năm biên 1900/2100, năm sinh và múi giờ vẫn hoạt động.

Kiểm tra: thêm xemngay/backend/test/frontend.test.js; npm test --prefix xemngay/backend; mở các URL mẫu trên trình duyệt.
Tệp dự kiến: xemngay/frontend/js/trang-xem-ngay.js, xemngay/backend/test/frontend.test.js; HTML chỉ nếu cần vùng thông báo lỗi. Cỡ S/M. Phụ thuộc: không.

## T11 — P2: cứu lịch sử Tarot hợp lệ khi có bản ghi hỏng

- [x] Lọc từng bản ghi: chon:[null], id không hợp lệ hoặc timestamp sai không che các bản ghi tốt.
- [x] JSON hỏng hoặc sai kiểu không làm trang crash; đọc lịch sử không tự ghi đè dữ liệu gốc.
- [x] Ghi gặp quota/storage bị chặn báo thất bại và giữ dữ liệu đã có.

Kiểm tra: VM với dữ liệu tốt trộn dữ liệu hỏng và lỗi storage; npm test --prefix Tarot/backend.
Tệp dự kiến: Tarot/frontend/js/lich-su.js, Tarot/frontend/js/trang-lich-su.js, Tarot/backend/test/frontend.test.js. Cỡ M. Phụ thuộc: không.

### Checkpoint 2

- [x] Các lỗi mới có input tái hiện và kết quả mong đợi cụ thể.
- [x] T07 được ghi rõ hoàn tất hay còn chờ topology; không đánh dấu đã kiểm chứng production chỉ từ test local.
- [x] Toàn bộ npm test xanh; dữ liệu cá nhân vẫn lưu theo cơ chế hiện hành.

## T12 — P2: drawer mobile có semantics và nền không tương tác

- [x] Khi mở menu, công nghệ hỗ trợ nhận đúng vùng đang mở và không duyệt tương tác nền.
- [x] Tab/Shift+Tab, Escape, chạm ngoài và đóng menu trả focus đúng.
- [x] Đổi breakpoint khôi phục đầy đủ scroll/focus/inert; menu desktop không bị ảnh hưởng.
- [ ] Kiểm tra bằng screen reader thực tế khi có thiết bị/phần mềm phù hợp; hiện chưa có.

Bằng chứng local: DOM/AX loại nền inert khỏi accessibility tree; Tab trap, Escape và đổi breakpoint về focus brand đã kiểm tra trên trình duyệt. Kiểm tra AX không được coi là nghiệm thu VoiceOver/TalkBack.

Kiểm tra: mở rộng tuvivietnam/backend/test/menu.test.js; kiểm tra DOM thật và VoiceOver/TalkBack hoặc screen reader sẵn có; node scripts/menu.js --kiem-tra nếu đổi nguồn sinh.
Tệp nguồn dự kiến: shared/site.js, scripts/menu.js, shared/site.css, tuvivietnam/backend/test/menu.test.js. HTML sinh lại là đầu ra tự động, không chỉnh tay từng trang. Cỡ M. Phụ thuộc: không.

## T13 — P2: smoke test các hành trình trên mobile và desktop

- [x] Trang chủ tại 1280/768/390/375 px không tràn ngang.
- [x] Bản đồ sao/hợp đôi ở trạng thái biểu mẫu, thần số học có kết quả ngày sinh 15/06/1990, lịch với 01/01/1900 và lịch sử Tarot rỗng trên origin mới đều không tràn ngang tại 375/768/1280 px, cao 900 px: 15/15 kiểm tra, scrollWidth bằng clientWidth 360/753/1265. Các kiểm tra kết quả ở 390 px trước đó cũng xanh.
- [x] Mobile trang chủ → lá số/bản đồ sao/thần số học truyền cùng ngày sinh; bản đồ sao/hợp đôi báo lỗi DST và sửa lại được; URL lịch sai quay về hôm nay, năm 1900 tính đúng và xóa lỗi; Tarot lưu lịch sử và xem lại được. Các luồng chạy trên site tĩnh không có backend.
- [x] Đo nút chính trang chủ 48 px, nút phụ/header 44 px; browser/viewport/kết quả ghi trong tasks/smoke.md.
- [ ] Tiếp tục nghiệm thu các trang/trạng thái/vùng chạm ngoài danh sách đã kiểm tra và localStorage bị chặn trực tiếp trong browser; Node/VM đã kiểm tra storage/quota.

Kiểm tra: checklist trên trình duyệt; các test frontend hiện có; npm test sau khi sửa lỗi tìm thấy.
Tệp nghiệm thu: tasks/smoke.md; không thêm bộ test trình duyệt hoặc dependency vì Node/VM và các kiểm tra DOM thật đã bao phủ các lỗi được sửa. Cỡ M. Phụ thuộc: T09, T10, T11, T12 cho vòng nghiệm thu đầy đủ.

Các mục rộng phía trên còn mở vì chưa đủ bằng chứng cho mọi trang/trạng thái, vùng chạm và storage/backend bị chặn trên trình duyệt thật; kiểm tra hồi quy Node/VM đã xanh.

## T14 — P3: đo trước khi tối ưu trang chủ

- [x] Ghi baseline engine Node và trình duyệt local: tải lạnh/ấm, LCP/CLS và thời gian tính; cấu hình và các trạng thái hồ sơ được ghi trong tasks/performance.md.
- [ ] Đối chiếu thêm CLS của lần tải mobile đầu tiên trước khi đóng nghiệm thu hiệu năng.
- [x] Chỉ thay phần có nút thắt đo được; ưu tiên tránh tính/tải phần chưa dùng, không thêm cache/worker theo suy đoán.
- [ ] Nếu tối ưu: so sánh trước/sau cùng kịch bản và kiểm tra đầu ra không đổi. Nếu không cần: lưu baseline và đóng task.

Kiểm tra: trace trình duyệt và test tổng hợp; node --test tuvivietnam/backend/test/tong-hop.test.js; npm test.
Tệp nghiệm thu: tasks/performance.md; tuvivietnam/frontend/js/trang-chu.js hoặc tong-hop.js chỉ nếu có bằng chứng cần sửa. Cỡ S/M. Phụ thuộc: T13; không trì hoãn bản sửa dữ liệu chỉ để chờ tối ưu.

Trạng thái: đã đo baseline engine Node cold/warm và PerformanceObserver trên trình duyệt local. LCP 84–564 ms; CLS warm 0, một lần mobile đầu tiên 0.119 rồi kiểm tra lại 0.027/warm 0. Còn theo dõi cold CLS; chưa chốt tối ưu và chưa thêm cache/worker hoặc đổi thuật toán.

## T15 — phát hành từng gói đã nghiệm thu

- [x] Review và tách mã nguồn thành các commit `2b2e460`, `34b7369`, `16daa5e`, giữ các test mới; tài liệu nghiệm thu có trong tasks.
- [x] Mỗi gói có kết quả npm test, smoke test liên quan, mô tả tác động và commit dùng để rollback trong tasks/release.md.
- [ ] Chỉ merge/push vào nhánh phát hành hoặc publish khi người dùng yêu cầu; sau phát hành kiểm tra lại URL thật.

Kiểm tra: git diff --check; npm test; smoke test local trước và URL thật sau khi được phép phát hành.
Tệp dự kiến: README/changelog khi cần và mô tả PR, không thêm mã ứng dụng chỉ để đóng gói. Cỡ S. Phụ thuộc: các task thuộc gói tương ứng; R0 gồm các bản sửa local đã có cùng T01/T03 và smoke test phù hợp.

Phạm vi hiện được phép: chuẩn bị/đẩy nhánh tính năng và draft PR phục vụ review. Nguồn Pages đã xác nhận là main; chưa được merge/publish main và chưa coi URL production là đã nhận bản sửa.

### Checkpoint cuối cho mỗi gói

- [ ] Đáp ứng tiêu chí của các task trong gói; ghi rõ việc chưa hoàn tất.
- [x] Không có lỗi tính đúng hoặc mất dữ liệu đã xác nhận bị che bởi kết quả test xanh.
- [x] Bản sửa sẵn sàng review; trạng thái local/đã push/đã triển khai được ghi chính xác.
