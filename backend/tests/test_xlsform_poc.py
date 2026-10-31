from pathlib import Path
from lxml import etree
from openpyxl import Workbook
from pyxform.xls2xform import xls2xform_convert


def _write_reference_xlsform(path: Path):
    wb = Workbook()
    survey = wb.active
    survey.title = 'survey'
    survey.append(['type', 'name', 'label::English (en)', 'label::Vietnamese (vi)', 'required', 'constraint', 'relevant', 'calculation', 'choice_filter'])
    rows = [
        ['text', 'name', 'Name', 'Tên', 'yes', '', '', '', ''],
        ['integer', 'age', 'Age', 'Tuổi', 'yes', '. >= 0 and . <= 120', '', '', '', ''],
        ['decimal', 'income', 'Income', 'Thu nhập', '', '. >= 0', '', '', '', ''],
        ['select_one yesno', 'consent', 'Consent', 'Đồng ý', 'yes', '', '', '', ''],
        ['select_multiple crops', 'crops', 'Crops', 'Cây trồng', '', '', '', '', ''],
        ['text', 'details', 'Details', 'Chi tiết', '', '', "selected(${crops}, 'rice') and ${age} >= 18", '', ''],
        ['calculate', 'double_income', '', '', '', '', '', '${income} * 2', ''],
        ['begin_group', 'location_group', 'Location', 'Địa điểm', '', '', '', '', ''],
        ['select_one province', 'province', 'Province', 'Tỉnh', '', '', '', '', ''],
        ['select_one district', 'district', 'District', 'Huyện', '', '', '', '', 'province=${province}'],
        ['geopoint', 'gps', 'GPS', 'GPS', '', '', '', '', ''],
        ['end_group', '', '', '', '', '', '', '', ''],
        ['begin_repeat', 'members', 'Members', 'Thành viên', '', '', '', '', ''],
        ['text', 'member_name', 'Member name', 'Tên thành viên', 'yes', '', '', '', ''],
        ['date', 'birth_date', 'Birth date', 'Ngày sinh', '', '', '', '', ''],
        ['time', 'visit_time', 'Visit time', 'Giờ', '', '', '', '', ''],
        ['image', 'photo', 'Photo', 'Ảnh', '', '', '', '', ''],
        ['end_repeat', '', '', '', '', '', '', '', ''],
    ]
    for row in rows:
        survey.append(row)
    choices = wb.create_sheet('choices')
    choices.append(['list_name', 'name', 'label::English (en)', 'label::Vietnamese (vi)', 'province'])
    choices.append(['yesno', 'yes', 'Yes', 'Có', ''])
    choices.append(['yesno', 'no', 'No', 'Không', ''])
    choices.append(['crops', 'rice', 'Rice', 'Lúa', ''])
    choices.append(['crops', 'coffee', 'Coffee', 'Cà phê', ''])
    choices.append(['province', 'p1', 'Province 1', 'Tỉnh 1', ''])
    choices.append(['district', 'd1', 'District 1', 'Huyện 1', 'p1'])
    settings = wb.create_sheet('settings')
    settings.append(['form_title', 'form_id', 'version', 'default_language'])
    settings.append(['Munashi reference', 'munashi_reference', '2026110101', 'English (en)'])
    wb.save(path)


def test_reference_xlsform_converts_to_structured_xform(tmp_path):
    source = tmp_path / 'reference.xlsx'
    target = tmp_path / 'reference.xml'
    _write_reference_xlsform(source)
    # Structural conversion is verified here. ODK Validate remains an external
    # Java-dependent acceptance gate and is reported separately when unavailable.
    warnings = xls2xform_convert(source, target, validate=False, enketo=False)
    xml = target.read_text(encoding='utf-8')
    root = etree.fromstring(xml.encode())
    assert root.tag.endswith('html')
    assert 'munashi_reference' in xml
    assert '2026110101' in xml
    assert '${income}' not in xml and '/data/income' in xml
    assert "selected(" in xml
    assert 'jr:choice-name' not in xml
    assert 'location_group' in xml
    assert 'members' in xml and 'jr:template' in xml
    assert 'choice_filter' not in xml
    assert 'district' in xml and 'province' in xml
    assert 'birth_date' in xml and 'visit_time' in xml
    assert 'photo' in xml and 'binary' in xml
    assert isinstance(warnings, list)
