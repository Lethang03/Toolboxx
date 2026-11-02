import sys
import openpyxl

def verify_file(filepath, mode):
    wb = openpyxl.load_workbook(filepath)
    ws = wb.active
    headers = [cell.value for cell in ws[1]]
    print(f"Total columns: {len(headers)}")

    row2 = [cell.value for cell in ws[2]]
    row3 = [cell.value for cell in ws[3]]
    row_texts = " ".join([str(v) for v in row2 + row3])

    if mode == 'labels':
        expected_headers = [
            "Mã bản ghi (ID)",
            "Mã UUID phiếu",
            "Thời gian gửi phiếu",
            "Trạng thái phiếu",
            "Vĩ độ",
            "Kinh độ",
            "Bạn đồng ý tham gia phiếu khảo sát thử nghiệm?",
            "Tên người khảo sát",
            "Mã hộ khảo sát",
            "Tên đại diện hộ (giả lập)",
            "Khu vực khảo sát",
            "Loại địa bàn",
            "Số nhân khẩu trong hộ",
            "Tình trạng nhà ở",
            "Thu nhập từ tiền lương (VNĐ/tháng)",
            "Thu nhập từ kinh doanh/nông nghiệp (VNĐ/tháng)",
            "Ăn uống, sinh hoạt (VNĐ/tháng)",
            "Học tập, y tế (VNĐ/tháng)",
            "Đánh giá mức độ thuận tiện khi điền biểu mẫu",
        ]
        missing_headers = [h for h in expected_headers if h not in headers]
        if missing_headers:
            print("[-] MISSING HEADERS:", missing_headers)
            sys.exit(1)

        expected_choices = [
            "Đồng ý", "Miền Trung", "Tây Nguyên", "Nông thôn", "Miền núi",
            "Nhà sở hữu", "Nhà thuê", "Rất dễ", "Dễ", "Đã duyệt", "Chờ duyệt",
            "Lê Thắng", "Trần Văn Bình", "Nguyễn Văn An", "Trần Thị Mai"
        ]
        missing_choices = [c for c in expected_choices if c not in row_texts]
        if missing_choices:
            print("[-] MISSING CHOICE TRANSLATIONS:", missing_choices)
            sys.exit(1)

        print("[+] XLSX VIETNAMESE VERIFICATION PASSED!")

    elif mode == 'raw':
        expected_raw_headers = [
            "_id", "_uuid", "_submitted_at", "_validation_status", "_latitude", "_longitude",
            "consent", "enumerator", "household_code", "head_name", "region", "location_type",
            "housing_type", "salary_income", "business_income", "satisfaction"
        ]
        missing_raw = [h for h in expected_raw_headers if h not in headers]
        if missing_raw:
            print("[-] MISSING RAW HEADERS:", missing_raw)
            sys.exit(1)

        expected_raw_codes = [
            "yes", "central", "highlands", "rural", "mountain", "owned", "rented",
            "very_easy", "easy", "approved", "submitted"
        ]
        missing_codes = [c for c in expected_raw_codes if c not in row_texts]
        if missing_codes:
            print("[-] MISSING RAW CODES:", missing_codes)
            sys.exit(1)

        print("[+] XLSX RAW DATA VERIFICATION PASSED!")

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: python verify_exported_file.py <path> <labels|raw>")
        sys.exit(1)
    verify_file(sys.argv[1], sys.argv[2])

