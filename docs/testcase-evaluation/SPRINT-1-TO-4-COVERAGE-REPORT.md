# SPRINT 1 TO 4 COVERAGE REPORT — GRAPHMIND (C1SE18)

## 1. Phân tách 4 Chỉ số Độ phủ (Không đánh đồng)

| Loại Độ phủ | Định nghĩa | Số liệu Thực tế (Verified) | Đánh giá |
|---|---|---|---|
| **Requirement Coverage** | % các `FR1–FR62` (MVP) có ít nhất 1 Test Case liên kết | **~92%** (phủ đủ 6 modules; thiếu BVA `25 MB` upload `FR53` & test `X-User-Role` spoofing `FR54`) | Tốt, cần bổ sung 2 lỗ hổng bảo mật/biên |
| **Test Case Coverage** | Tổng số Test Cases thiết kế trên 4 Sprint | **`120` Test Cases** (`39` S1 + `33` S2 + `22` S3 + `26` S4) | Đầy đủ cho quy mô Capstone 1 |
| **Execution Coverage** | % Test Cases đã thực thi | **`100%`** theo Excel (`120/120`); **85/120** kiểm chứng chạy lại trực tiếp bằng `pytest` (`75 Pass, 10 Fail`), còn lại là Playwright UI (`20`), Locust (`9`) & Live Full-Stack (`6`) có HTML/CSV report | Tốt, nhưng cần fix 6 ca drift |
| **Code Coverage** | % Statement/Branch thực thi từ công cụ đo (`pytest-cov`) | **UNVERIFIED** (không có báo cáo `pytest-cov` trong repo) | Cần chạy `pytest --cov=app` |

---

## 2. Phân bổ Theo Kỹ thuật & Loại Kiểm thử (`120` Test Cases)

| Nhóm kiểm thử | Sprint 1 | Sprint 2 | Sprint 3 | Sprint 4 | Tổng | Tỷ trọng |
|---|---:|---:|---:|---:|---:|---:|
| Functional / API / RBAC / Governance | 15 | 15 | 9 | 9 | **48** | 40.0% |
| Static Inspection (`compile()`, file/route/ORM check) | 5 | 4 | 3 | 6 | **18** | 15.0% |
| UI E2E (Playwright Chromium) | 7 | 5 | 4 | 4 | **20** | 16.7% |
| AI / GraphRAG Quality (DeepEval 4.3.4) | 5 | 5 | 2 | 3 | **15** | 12.5% |
| Performance & Load (Locust 20 → 150 VU) | 3 | 2 | 2 | 2 | **9** | 7.5% |
| Explicit Black-box (BVA / ECP / Decision Table) | 2 | 1 | 1 | 1 | **5** | 4.2% |
| Explicit White-box (Branch / Path / Loop) | 1 | 1 | 1 | 1 | **4** | 3.3% |
| Live Full-Stack Docker E2E (Sprint 4) | 0 | 0 | 0 | 5 | **5** | 4.2% |
| *(Một số ca vừa là Functional vừa gắn nhãn Static/Live)* | **39** | **33** | **22** | **26** | **120** | **100%** |

- **Regression Coverage:** Các bài test Sprint 1–4 được chạy đồng thời trong cùng CI workflow (`.github/workflows/ci.yml`), tuy nhiên lệnh CI đang gắn `|| true` ở dòng `pytest` nên **6 lỗi regression ở Sprint 2–3 không làm đỏ CI** và bị lọt qua!
