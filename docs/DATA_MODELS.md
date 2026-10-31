# DATA MODELS & SCHEMA CONTRACT SPECIFICATION — MUNASHI TOOLBOX

**Mục tiêu:** Định nghĩa cấu trúc dữ liệu JSON Schema chuẩn cho Form Builder và Submissions.  

---

## 1. FORM BUILDER SCHEMA JSON (SURVEY DEFINITION SCHEMA)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "MunashiSurveySchema",
  "type": "object",
  "required": ["uid", "title", "version", "questions"],
  "properties": {
    "uid": { "type": "string" },
    "title": { "type": "string" },
    "version": { "type": "string" },
    "default_language": { "type": "string", "default": "vi" },
    "languages": { "type": "array", "items": { "type": "string" } },
    "questions": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["name", "type", "label"],
        "properties": {
          "id": { "type": "string" },
          "name": { "type": "string" },
          "type": {
            "type": "string",
            "enum": [
              "text", "integer", "decimal", "select_one", "select_multiple",
              "geopoint", "image", "audio", "video", "date", "time",
              "datetime", "note", "calculate", "barcode", "acknowledge",
              "begin_group", "end_group", "begin_repeat", "end_repeat"
            ]
          },
          "label": {
            "type": "object",
            "additionalProperties": { "type": "string" }
          },
          "hint": {
            "type": "object",
            "additionalProperties": { "type": "string" }
          },
          "required": { "type": "boolean", "default": false },
          "relevant": { "type": "string" },
          "constraint": { "type": "string" },
          "constraint_message": {
            "type": "object",
            "additionalProperties": { "type": "string" }
          },
          "calculation": { "type": "string" },
          "choice_filter": { "type": "string" },
          "select_from_list_name": { "type": "string" }
        }
      }
    },
    "choices": {
      "type": "object",
      "additionalProperties": {
        "type": "array",
        "items": {
          "type": "object",
          "required": ["name", "label"],
          "properties": {
            "name": { "type": "string" },
            "label": {
              "type": "object",
              "additionalProperties": { "type": "string" }
            },
            "filter_value": { "type": "string" }
          }
        }
      }
    }
  }
}
```

---

## 2. SUBMISSION PAYLOAD JSON (DYNAMIC SUBMISSION DATA)

```json
{
  "submission_uuid": "d4a5b6c7-8e9f-4a1b-9c2d-3e4f5a6b7c8d",
  "form_id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "form_version": "v1.0.0",
  "device_id": "collector-android-042",
  "submitted_at": "2026-10-31T15:30:00.000Z",
  "data": {
    "surveyor_name": "Nguyen Van A",
    "household_head": "Tran Van B",
    "age": 42,
    "has_farming_land": "yes",
    "farming_area_m2": 1500.5,
    "crops": ["rice", "corn"],
    "location": {
      "latitude": 13.9833,
      "longitude": 108.0000,
      "altitude": 750.2,
      "accuracy": 4.5
    },
    "household_photo": "photo_1730363400.jpg",
    "interview_audio": "audio_interview_01.mp3",
    "family_members": [
      { "member_name": "Tran Thi C", "relation": "wife", "member_age": 40 },
      { "member_name": "Tran Van D", "relation": "son", "member_age": 16 }
    ]
  }
}
```

