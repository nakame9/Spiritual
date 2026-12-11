# Bản sửa chờ review — 11/12/2026

Nhánh: `codex/stability-and-ux`. [PR nháp #1](https://github.com/nakame9/Spiritual/pull/1), base `main` tại `434e6ee8ef867f94c840e0050d01b0e39b8fbf81`.

## Các gói thay đổi

| Commit | Tác động | Hoàn tác riêng khi cần |
| --- | --- | --- |
| `2b2e460` | CI Windows/Linux, Node 24/26; một tên tài liệu thiết kế, giữ bản lịch sử; LF khi checkout | `git revert 2b2e460` |
| `34b7369` | Rollback khi lưu kho lỗi; boolean quản trị; limiter và proxy allowlist | `git revert 34b7369` |
| `16daa5e` | Sửa ngày/giờ/DST, hồ sơ, Tarot, AI dự phòng, thần số học và menu mobile; test hồi quy | `git revert 16daa5e` |

Hoàn tác toàn bộ gói theo thứ tự ngược: frontend, backend rồi CI. Đây là hướng dẫn, chưa chạy revert. Nếu PR được squash, dùng commit merge thực tế để rollback và kiểm tra lại trước khi đẩy lên nhánh xuất bản.

Không thêm dependency hay migration dữ liệu. Backend tùy chọn có cấu hình `TRUST_PROXY` mới; mặc định không tin proxy. Production hiện chỉ là GitHub Pages nên không có bước cấu hình backend.

## Bằng chứng trước review

- `npm test`: **120/120 pass**, không skip/retry; 65 Tử vi, 17 Tarot, 16 Zodiac, 12 Numerology, 10 Xem ngày. Log local: `test-120-20261211.log` trong thư mục artifact của chat.
- Generator: menu khớp **46 trang**, thư viện khớp **16 bài**.
- Checkout Windows mới tại `16daa5e`: sạch, không trùng tên; 51 HTML/XML dùng LF, generator khớp.
- [Smoke test](smoke.md): các hành trình chính và bố cục 375/390/768/1280; tách rõ phần Node/VM, browser và thiết bị chưa kiểm tra.
- [Baseline hiệu năng](performance.md): đã có số đo Node/PerformanceObserver; cold CLS và screen reader thật còn theo dõi.
- [CI hosted source tại 16daa5e](https://github.com/nakame9/Spiritual/actions/runs/48766483589): **4/4 job thành công**, Windows/Linux × Node 24/26; checkout, npm ci đủ năm backend và npm test đều xanh. Chưa tạo một nhánh cố tình lỗi để kiểm tra failure path hosted.

## Trạng thái phát hành

Đã push nhánh sửa và mở PR nháp. **Chưa merge/publish**, URL production vẫn dùng `main`. Đã đọc cấu hình Pages qua GitHub API: `build_type=legacy`, `source.branch=main`, `source.path=/`.

Sau khi được yêu cầu xuất bản: kiểm tra CI của head được merge, merge PR, đợi Pages build thành công, rồi kiểm tra lại trang chủ, chuyển công cụ, lịch và Tarot tại URL thật. Không yêu cầu đưa backend lên server cho các bản sửa frontend này.
