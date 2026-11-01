# -*- coding: utf-8 -*-
"""
XLSForm Parser for Munashi Toolbox
Supports Excel (.xlsx, .xls), CSV, TSV, and JSON formats.
Follows standard ODK / KoboToolbox / pyxform specifications.
Correctly separates XLSForm metadata fields (start, end, today, deviceid, username, etc.)
from interactive survey questions.
"""

import io
import re
import csv
import json
import logging
from typing import Dict, List, Any, Tuple, Optional
import openpyxl

logger = logging.getLogger(__name__)

# Standard XLSForm / ODK / KoboToolbox Survey Question Types
SUPPORTED_TYPES = {
    'text': 'text',
    'string': 'text',
    'integer': 'integer',
    'int': 'integer',
    'decimal': 'decimal',
    'number': 'decimal',
    'select_one': 'select_one',
    'select_multiple': 'select_multiple',
    'select1': 'select_one',
    'select': 'select_multiple',
    'geopoint': 'geopoint',
    'gps': 'geopoint',
    'geotrace': 'geotrace',
    'geoshape': 'geoshape',
    'image': 'image',
    'photo': 'image',
    'audio': 'audio',
    'video': 'video',
    'date': 'date',
    'time': 'time',
    'datetime': 'datetime',
    'dateTime': 'datetime',
    'note': 'note',
    'calculate': 'calculate',
    'barcode': 'barcode',
    'acknowledge': 'note',
    'begin_group': 'begin_group',
    'end_group': 'end_group',
    'begin_repeat': 'begin_repeat',
    'end_repeat': 'end_repeat',
}

# Standard XLSForm Metadata Types (collected automatically by runtime, not questions)
METADATA_TYPES = {
    'start': 'datetime',
    'end': 'datetime',
    'today': 'date',
    'deviceid': 'string',
    'imei': 'string',
    'phonenumber': 'string',
    'username': 'string',
    'email': 'string',
    'simserial': 'string',
    'subscriberid': 'string',
    'audit': 'audit',
}


def _normalize_lang_key(key: str) -> str:
    """Normalize language labels such as 'label::Vietnamese (vi)' or 'label::vi' -> 'vi'"""
    match = re.search(r'\(([^)]+)\)', key)
    if match:
        code = match.group(1).lower().strip()
        if code in ('vi', 'vn'):
            return 'vi'
        if code in ('en', 'us', 'gb'):
            return 'en'
        return code
    
    clean = key.lower().strip()
    if 'viet' in clean or 'tiếng việt' in clean or clean.endswith('vi'):
        return 'vi'
    if 'eng' in clean or clean.endswith('en'):
        return 'en'
    return 'vi'


def _extract_multilang(row_dict: Dict[str, Any], prefix: str, default_val: str = '') -> Dict[str, str]:
    """Extract multilingual strings like label::English, label::Vietnamese, or plain label"""
    result: Dict[str, str] = {}
    
    for k, v in row_dict.items():
        if v is None:
            continue
        v_str = str(v).strip()
        if not v_str:
            continue
            
        lower_k = k.lower().strip()
        if lower_k == prefix:
            result['vi'] = v_str
            result['en'] = v_str
        elif lower_k.startswith(f"{prefix}::") or lower_k.startswith(f"{prefix}:"):
            lang = _normalize_lang_key(lower_k.split(':', 1)[1])
            result[lang] = v_str

    if not result and default_val:
        result['vi'] = default_val
        result['en'] = default_val
    elif result and 'vi' not in result and 'en' in result:
        result['vi'] = result['en']
    elif result and 'en' not in result and 'vi' in result:
        result['en'] = result['vi']
        
    return result


def sanitize_schema_metadata(schema_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Separates metadata fields (start, end, today, deviceid, username) from interactive survey questions
    to protect both newly imported and pre-existing legacy form assets.
    """
    if not isinstance(schema_data, dict):
        return schema_data

    questions = schema_data.get('questions', [])
    metadata = list(schema_data.get('metadata', []))
    meta_names = {m.get('name') for m in metadata if isinstance(m, dict) and m.get('name')}

    clean_questions = []
    for q in questions:
        q_name = str(q.get('name', '')).lower().strip()
        q_type = str(q.get('type', '')).lower().strip()

        # Check if question is an XLSForm metadata type or named start/end with type text
        is_metadata = (
            q_type in METADATA_TYPES or
            (q_name in ('start', 'end', 'today', 'deviceid') and q_type in ('text', 'string', 'datetime', 'date'))
        )

        if is_metadata:
            if q_name not in meta_names:
                actual_type = q_type if q_type in METADATA_TYPES else q_name
                metadata.append({
                    'name': q.get('name', q_name),
                    'type': actual_type,
                    'dataType': METADATA_TYPES.get(actual_type, 'string'),
                    'label': q.get('label', {}).get('vi', q_name) if isinstance(q.get('label'), dict) else str(q.get('label') or q_name)
                })
                meta_names.add(q_name)
        else:
            clean_questions.append(q)

    schema_data['questions'] = clean_questions
    schema_data['metadata'] = metadata
    return schema_data


def parse_xlsform_workbook(file_bytes_or_stream, filename: str = '') -> Dict[str, Any]:
    """
    Parse an Excel (.xlsx / .xls) workbook containing standard XLSForm sheets.
    """
    warnings: List[str] = []
    errors: List[str] = []
    questions: List[Dict[str, Any]] = []
    metadata_fields: List[Dict[str, Any]] = []
    choice_lists: Dict[str, List[Dict[str, Any]]] = {}
    settings: Dict[str, Any] = {}
    survey_title = 'Nhập từ XLSForm'

    try:
        if isinstance(file_bytes_or_stream, bytes):
            stream = io.BytesIO(file_bytes_or_stream)
        else:
            stream = file_bytes_or_stream

        wb = openpyxl.load_workbook(stream, data_only=True)
        sheet_map = {name.lower().strip(): name for name in wb.sheetnames}

        # 1. Parse Settings Sheet
        settings_sheet_name = sheet_map.get('settings')
        if settings_sheet_name:
            ws_settings = wb[settings_sheet_name]
            rows = list(ws_settings.iter_rows(values_only=True))
            if rows and len(rows) > 1:
                headers = [str(h).lower().strip() if h is not None else '' for h in rows[0]]
                values = rows[1]
                for h, val in zip(headers, values):
                    if h and val is not None:
                        settings[h] = str(val).strip()
                if 'form_title' in settings:
                    survey_title = settings['form_title']
                elif 'title' in settings:
                    survey_title = settings['title']

        # 2. Parse Choices Sheet
        choices_sheet_name = sheet_map.get('choices')
        if choices_sheet_name:
            ws_choices = wb[choices_sheet_name]
            c_rows = list(ws_choices.iter_rows(values_only=True))
            if c_rows and len(c_rows) > 1:
                headers = [str(h).strip() if h is not None else '' for h in c_rows[0]]
                h_lower = [h.lower() for h in headers]
                
                list_name_idx = -1
                for idx, h in enumerate(h_lower):
                    if h in ('list_name', 'list name', 'listname'):
                        list_name_idx = idx
                        break
                        
                name_idx = -1
                for idx, h in enumerate(h_lower):
                    if h == 'name':
                        name_idx = idx
                        break

                if list_name_idx != -1 and name_idx != -1:
                    for row_idx, r in enumerate(c_rows[1:], start=2):
                        if not r or all(cell is None for cell in r):
                            continue
                        row_dict = {headers[i]: r[i] for i in range(min(len(headers), len(r)))}
                        list_name = str(r[list_name_idx]).strip() if r[list_name_idx] is not None else ''
                        opt_name = str(r[name_idx]).strip() if r[name_idx] is not None else ''
                        if not list_name or not opt_name:
                            continue
                            
                        labels = _extract_multilang(row_dict, 'label', default_val=opt_name)
                        
                        # Filter value for cascading select
                        filter_val = None
                        for h_key, val in row_dict.items():
                            lower_h = h_key.lower().strip()
                            if lower_h not in ('list_name', 'name') and not lower_h.startswith('label') and val is not None:
                                filter_val = str(val).strip()
                                break
                                
                        if list_name not in choice_lists:
                            choice_lists[list_name] = []
                            
                        choice_lists[list_name].append({
                            'id': f"opt-{list_name}-{opt_name}",
                            'name': opt_name,
                            'label': labels,
                            'filterValue': filter_val or ''
                        })

        # 3. Parse Survey Sheet
        survey_sheet_name = sheet_map.get('survey') or sheet_map.get('questions')
        if not survey_sheet_name and len(wb.sheetnames) > 0:
            survey_sheet_name = wb.sheetnames[0]
            warnings.append(f"Không tìm thấy sheet 'survey', sử dụng sheet đầu tiên: '{survey_sheet_name}'")

        if not survey_sheet_name:
            errors.append("Tệp Excel không chứa sheet 'survey' hợp lệ.")
            return {
                'valid': False,
                'surveyTitle': survey_title,
                'questionCount': 0,
                'choiceListCount': 0,
                'metadataCount': 0,
                'questions': [],
                'metadata': [],
                'choiceLists': {},
                'warnings': warnings,
                'errors': errors
            }

        ws_survey = wb[survey_sheet_name]
        s_rows = list(ws_survey.iter_rows(values_only=True))
        if not s_rows or len(s_rows) < 2:
            errors.append("Sheet 'survey' không có hàng tiêu đề hoặc không có câu hỏi nào.")
            return {
                'valid': False,
                'surveyTitle': survey_title,
                'questionCount': 0,
                'choiceListCount': 0,
                'metadataCount': 0,
                'questions': [],
                'metadata': [],
                'choiceLists': {},
                'warnings': warnings,
                'errors': errors
            }

        headers = [str(h).strip() if h is not None else '' for h in s_rows[0]]
        h_lower = [h.lower() for h in headers]
        
        type_idx = -1
        name_idx = -1
        for idx, h in enumerate(h_lower):
            if h == 'type':
                type_idx = idx
            elif h == 'name':
                name_idx = idx

        if type_idx == -1:
            errors.append("Sheet 'survey' bắt buộc phải có cột 'type'.")
            return {
                'valid': False,
                'surveyTitle': survey_title,
                'questionCount': 0,
                'choiceListCount': 0,
                'metadataCount': 0,
                'questions': [],
                'metadata': [],
                'choiceLists': {},
                'warnings': warnings,
                'errors': errors
            }

        group_stack: List[str] = []
        question_order = 1

        for r_idx, r in enumerate(s_rows[1:], start=2):
            if not r or all(cell is None for cell in r):
                continue
            row_dict = {headers[i]: r[i] for i in range(min(len(headers), len(r)))}
            raw_type = str(r[type_idx]).strip() if r[type_idx] is not None else ''
            if not raw_type:
                continue

            raw_name = str(r[name_idx]).strip() if name_idx != -1 and r[name_idx] is not None else ''
            base_type = raw_type.split()[0].lower()
            lower_name = raw_name.lower().strip()

            # A. Handle Standard XLSForm Metadata fields (start, end, today, deviceid, username, etc.)
            # These are NOT questions to be rendered or answered by respondents!
            if base_type in METADATA_TYPES or (lower_name in METADATA_TYPES and base_type in METADATA_TYPES):
                meta_name = raw_name or base_type
                meta_label = str(row_dict.get('label') or meta_name).strip()
                metadata_fields.append({
                    'name': meta_name,
                    'type': base_type,
                    'dataType': METADATA_TYPES.get(base_type, 'string'),
                    'label': meta_label
                })
                continue

            # B. Handle Group / Repeat controls
            if raw_type.startswith('begin_group') or raw_type.startswith('begin group'):
                group_id = raw_name or f"grp_{question_order}"
                group_stack.append(group_id)
                continue
            elif raw_type.startswith('end_group') or raw_type.startswith('end group'):
                if group_stack:
                    group_stack.pop()
                continue
            elif raw_type.startswith('begin_repeat') or raw_type.startswith('begin repeat'):
                repeat_id = raw_name or f"rep_{question_order}"
                group_stack.append(repeat_id)
                continue
            elif raw_type.startswith('end_repeat') or raw_type.startswith('end repeat'):
                if group_stack:
                    group_stack.pop()
                continue

            # C. Parse Question Type & Choice List
            q_type = 'text'
            choice_list_name = None

            if raw_type.startswith('select_one ') or raw_type.startswith('select1 '):
                q_type = 'select_one'
                parts = raw_type.split(None, 1)
                if len(parts) > 1:
                    choice_list_name = parts[1].strip()
            elif raw_type.startswith('select_multiple ') or raw_type.startswith('select '):
                q_type = 'select_multiple'
                parts = raw_type.split(None, 1)
                if len(parts) > 1:
                    choice_list_name = parts[1].strip()
            else:
                if base_type not in SUPPORTED_TYPES:
                    warnings.append(f"Kiểu '{raw_type}' chưa được hỗ trợ chuẩn xác, tự động gán kiểu 'text'.")
                q_type = SUPPORTED_TYPES.get(base_type, 'text')

            if not raw_name:
                raw_name = f"q_{question_order}"

            labels = _extract_multilang(row_dict, 'label', default_val=f"Câu hỏi {raw_name}")
            hints = _extract_multilang(row_dict, 'hint')
            constraint_msgs = _extract_multilang(row_dict, 'constraint_message')

            # Required
            required = False
            for k, val in row_dict.items():
                if k.lower() == 'required' and val is not None:
                    v_str = str(val).lower().strip()
                    required = v_str in ('yes', 'true', '1')
                    break

            # Relevant (Skip logic)
            relevant = None
            for k, val in row_dict.items():
                if k.lower() in ('relevant', 'skip_logic') and val is not None:
                    relevant = str(val).strip()
                    break

            # Constraint
            constraint = None
            for k, val in row_dict.items():
                if k.lower() in ('constraint', 'validation') and val is not None:
                    constraint = str(val).strip()
                    break

            # Calculation
            calculation = None
            for k, val in row_dict.items():
                if k.lower() in ('calculation', 'calculate') and val is not None:
                    calculation = str(val).strip()
                    break

            # Choice Filter
            choice_filter = None
            for k, val in row_dict.items():
                if k.lower() in ('choice_filter', 'choice filter') and val is not None:
                    choice_filter = str(val).strip()
                    break

            q_obj = {
                'id': f"q-imp-{question_order}-{raw_name}",
                'name': raw_name,
                'type': q_type,
                'label': labels,
                'required': required,
                'order': question_order,
            }

            if hints:
                q_obj['hint'] = hints
            if relevant:
                q_obj['relevant'] = relevant
            if constraint:
                q_obj['constraint'] = constraint
            if constraint_msgs:
                q_obj['constraintMessage'] = constraint_msgs
            if calculation:
                q_obj['calculation'] = calculation
            if choice_filter:
                q_obj['choiceFilter'] = choice_filter
            if choice_list_name:
                q_obj['choiceListName'] = choice_list_name
            if group_stack:
                q_obj['groupId'] = group_stack[-1]

            questions.append(q_obj)
            question_order += 1

    except Exception as e:
        logger.exception("Error parsing XLSForm workbook")
        errors.append(f"Không thể đọc tệp XLSForm: {str(e)}")

    valid = len(errors) == 0 and (len(questions) > 0 or len(metadata_fields) > 0)
    if len(questions) == 0 and len(metadata_fields) == 0 and not errors:
        errors.append("Không tìm thấy câu hỏi khảo sát nào trong tệp.")

    return {
        'valid': valid,
        'surveyTitle': survey_title,
        'questionCount': len(questions),
        'choiceListCount': len(choice_lists),
        'metadataCount': len(metadata_fields),
        'questions': questions,
        'metadata': metadata_fields,
        'choiceLists': choice_lists,
        'settings': settings,
        'warnings': warnings,
        'errors': errors
    }


def parse_xlsform_csv(csv_content: str, filename: str = '') -> Dict[str, Any]:
    """
    Parse a CSV text containing XLSForm survey headers (type, name, label, etc.)
    """
    warnings: List[str] = []
    errors: List[str] = []
    questions: List[Dict[str, Any]] = []
    metadata_fields: List[Dict[str, Any]] = []
    choice_lists: Dict[str, List[Dict[str, Any]]] = {}
    survey_title = 'Nhập từ CSV XLSForm'

    try:
        lines = [line for line in csv_content.splitlines() if line.strip()]
        if not lines or len(lines) < 2:
            return {
                'valid': False,
                'surveyTitle': survey_title,
                'questionCount': 0,
                'choiceListCount': 0,
                'metadataCount': 0,
                'questions': [],
                'metadata': [],
                'choiceLists': {},
                'warnings': [],
                'errors': ['Tệp CSV rỗng hoặc chỉ có dòng tiêu đề.']
            }

        # Detect delimiter
        first_line = lines[0]
        delimiter = '\t' if '\t' in first_line else (';' if ';' in first_line and ',' not in first_line else ',')
        reader = csv.DictReader(lines, delimiter=delimiter)

        headers = reader.fieldnames or []
        h_lower = {h.lower().strip(): h for h in headers if h}

        if 'type' not in h_lower:
            return {
                'valid': False,
                'surveyTitle': survey_title,
                'questionCount': 0,
                'choiceListCount': 0,
                'metadataCount': 0,
                'questions': [],
                'metadata': [],
                'choiceLists': {},
                'warnings': [],
                'errors': ["Cột 'type' là bắt buộc trong tệp CSV khảo sát."]
            }

        type_col = h_lower['type']
        name_col = h_lower.get('name')

        group_stack: List[str] = []
        order = 1

        for row in reader:
            raw_type = (row.get(type_col) or '').strip()
            if not raw_type:
                continue

            raw_name = (row.get(name_col) or '').strip() if name_col else ''
            base_type = raw_type.split()[0].lower()
            lower_name = raw_name.lower().strip()

            # Handle Standard XLSForm Metadata fields (start, end, today, deviceid, username, etc.)
            if base_type in METADATA_TYPES or (lower_name in METADATA_TYPES and base_type in METADATA_TYPES):
                meta_name = raw_name or base_type
                meta_label = str(row.get('label') or meta_name).strip()
                metadata_fields.append({
                    'name': meta_name,
                    'type': base_type,
                    'dataType': METADATA_TYPES.get(base_type, 'string'),
                    'label': meta_label
                })
                continue

            if raw_type.startswith('begin_group') or raw_type.startswith('begin group'):
                group_stack.append(raw_name or f"grp_{order}")
                continue
            elif raw_type.startswith('end_group') or raw_type.startswith('end group'):
                if group_stack:
                    group_stack.pop()
                continue
            elif raw_type.startswith('begin_repeat') or raw_type.startswith('begin repeat'):
                group_stack.append(raw_name or f"rep_{order}")
                continue
            elif raw_type.startswith('end_repeat') or raw_type.startswith('end repeat'):
                if group_stack:
                    group_stack.pop()
                continue

            q_type = 'text'
            choice_list_name = None

            if raw_type.startswith('select_one '):
                q_type = 'select_one'
                parts = raw_type.split(None, 1)
                if len(parts) > 1:
                    choice_list_name = parts[1].strip()
            elif raw_type.startswith('select_multiple '):
                q_type = 'select_multiple'
                parts = raw_type.split(None, 1)
                if len(parts) > 1:
                    choice_list_name = parts[1].strip()
            else:
                if base_type not in SUPPORTED_TYPES:
                    warnings.append(f"Kiểu '{raw_type}' chưa được hỗ trợ chuẩn xác, tự động gán kiểu 'text'.")
                q_type = SUPPORTED_TYPES.get(base_type, 'text')

            if not raw_name:
                raw_name = f"q_{order}"

            labels = _extract_multilang(row, 'label', default_val=f"Câu hỏi {raw_name}")
            hints = _extract_multilang(row, 'hint')

            req_val = ''
            for k in ('required', 'require', 'mandatory'):
                if k in h_lower and row.get(h_lower[k]):
                    req_val = row[h_lower[k]].strip().lower()
                    break
            required = req_val in ('yes', 'true', '1')

            relevant = None
            for k in ('relevant', 'skip_logic'):
                if k in h_lower and row.get(h_lower[k]):
                    relevant = row[h_lower[k]].strip()
                    break

            constraint = None
            for k in ('constraint', 'validation'):
                if k in h_lower and row.get(h_lower[k]):
                    constraint = row[h_lower[k]].strip()
                    break

            calculation = None
            for k in ('calculation', 'calculate'):
                if k in h_lower and row.get(h_lower[k]):
                    calculation = row[h_lower[k]].strip()
                    break

            q_obj = {
                'id': f"q-imp-{order}-{raw_name}",
                'name': raw_name,
                'type': q_type,
                'label': labels,
                'required': required,
                'order': order,
            }

            if hints:
                q_obj['hint'] = hints
            if relevant:
                q_obj['relevant'] = relevant
            if constraint:
                q_obj['constraint'] = constraint
            if calculation:
                q_obj['calculation'] = calculation
            if choice_list_name:
                q_obj['choiceListName'] = choice_list_name
            if group_stack:
                q_obj['groupId'] = group_stack[-1]

            questions.append(q_obj)
            order += 1

    except Exception as e:
        logger.exception("Error parsing XLSForm CSV")
        errors.append(f"Lỗi phân tích CSV: {str(e)}")

    valid = len(errors) == 0 and (len(questions) > 0 or len(metadata_fields) > 0)
    return {
        'valid': valid,
        'surveyTitle': survey_title,
        'questionCount': len(questions),
        'choiceListCount': len(choice_lists),
        'metadataCount': len(metadata_fields),
        'questions': questions,
        'metadata': metadata_fields,
        'choiceLists': choice_lists,
        'warnings': warnings,
        'errors': errors
    }


def parse_xlsform(file_data: Any, filename: str = '') -> Dict[str, Any]:
    """
    Main entry point: Automatically detects file format and parses XLSForm.
    """
    if isinstance(file_data, str):
        content = file_data.strip()
        # JSON format
        if content.startswith('{'):
            try:
                parsed = json.loads(content)
                questions = parsed.get('questions') or parsed.get('survey') or []
                choices = parsed.get('choiceLists') or parsed.get('choices') or {}
                metadata = parsed.get('metadata') or []
                sanitized = sanitize_schema_metadata({'questions': questions, 'metadata': metadata})
                return {
                    'valid': len(sanitized['questions']) > 0 or len(sanitized['metadata']) > 0,
                    'surveyTitle': parsed.get('title') or 'Nhập từ JSON',
                    'questionCount': len(sanitized['questions']),
                    'choiceListCount': len(choices),
                    'metadataCount': len(sanitized['metadata']),
                    'questions': sanitized['questions'],
                    'metadata': sanitized['metadata'],
                    'choiceLists': choices,
                    'warnings': [],
                    'errors': [] if (len(sanitized['questions']) > 0 or len(sanitized['metadata']) > 0) else ['JSON không chứa danh sách câu hỏi.']
                }
            except Exception as e:
                return {
                    'valid': False,
                    'surveyTitle': 'Lỗi JSON',
                    'questionCount': 0,
                    'choiceListCount': 0,
                    'metadataCount': 0,
                    'questions': [],
                    'metadata': [],
                    'choiceLists': {},
                    'warnings': [],
                    'errors': [f'JSON không hợp lệ: {str(e)}']
                }
        # CSV format
        return parse_xlsform_csv(content, filename)

    # Raw bytes or uploaded file object
    if hasattr(file_data, 'read'):
        raw_bytes = file_data.read()
    elif isinstance(file_data, bytes):
        raw_bytes = file_data
    else:
        raw_bytes = bytes(file_data)

    # Check magic bytes for ZIP / XLSX (PK\x03\x04)
    if raw_bytes.startswith(b'PK\x03\x04') or filename.lower().endswith(('.xlsx', '.xlsm')):
        return parse_xlsform_workbook(raw_bytes, filename)

    # Check if text/csv/json
    try:
        text = raw_bytes.decode('utf-8')
        if text.strip().startswith('{'):
            return parse_xlsform(text, filename)
        return parse_xlsform_csv(text, filename)
    except UnicodeDecodeError:
        # Fallback to excel workbook
        return parse_xlsform_workbook(raw_bytes, filename)
