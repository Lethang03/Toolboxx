// ==============================================================================
// TEST SUITE: XLSFORM IMPORT ENGINE VERIFICATION
// ==============================================================================

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const BASE_URL = 'http://localhost/api/v1';

async function api(endpoint, token, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!options.isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body,
  });
  let body = null;
  const cType = res.headers.get('content-type') || '';
  if (cType.includes('application/json')) {
    body = await res.json();
  } else {
    body = await res.text();
  }
  return { status: res.status, body };
}

async function run() {
  console.log('==============================================================================');
  console.log(' MUNASHI TOOLBOX — REAL XLSFORM IMPORT VERIFICATION');
  console.log('==============================================================================\n');

  // 1. Authenticate as Admin
  console.log('[*] Step 1: Authenticating as Super Admin...');
  const loginRes = await api('/auth/login/', null, {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@munashi.org', password: 'MunashiAdmin2026!' })
  });
  assert(loginRes.status === 200, `Admin login failed: ${JSON.stringify(loginRes.body)}`);
  const token = loginRes.body.token || loginRes.body.access;
  console.log('✅ PASS: Super Admin authenticated successfully');

  // 2. Create a test project for XLSForm import
  console.log('\n[*] Step 2: Creating a dedicated project for XLSForm test...');
  const projRes = await api('/projects/', token, {
    method: 'POST',
    body: JSON.stringify({
      title: `XLSForm Import Test ${Date.now()}`,
      description: 'Dự án kiểm thử tính năng nhập tệp XLSForm Excel/CSV',
      sector: 'agriculture'
    })
  });
  assert(projRes.status === 201, 'Project creation failed');
  const projectId = projRes.body.id;
  console.log(`✅ PASS: Test project created: ${projectId}`);

  // 3. Generate reference XLSForm .xlsx using python on host
  console.log('\n[*] Step 3: Generating reference XLSForm (.xlsx) workbook...');
  const localXlsx = path.resolve('test_survey_upload.xlsx');
  execSync('python -c "import sys; sys.path.insert(0, \'backend\'); from tests.test_xlsform_poc import _write_reference_xlsform; from pathlib import Path; _write_reference_xlsform(Path(\'test_survey_upload.xlsx\'))"');
  assert(fs.existsSync(localXlsx), 'Local test xlsx file must exist');
  const fileBytes = fs.readFileSync(localXlsx);
  console.log(`✅ PASS: Generated reference XLSForm workbook (${fileBytes.length} bytes)`);

  // 4. Test Multipart Upload of .xlsx XLSForm
  console.log('\n[*] Step 4: Testing multipart upload of .xlsx file to /form/import-xlsform/...');
  const boundary = '----WebKitFormBoundaryXlsTest' + Date.now();
  const fileBuffer = fs.readFileSync(localXlsx);

  // Build multipart form data manually with Node Buffer
  const preFile = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="mode"\r\n\r\nreplace\r\n` +
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="test_survey.xlsx"\r\n` +
    `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n`
  );
  const postFile = Buffer.from(`\r\n--${boundary}--\r\n`);
  const multipartBody = Buffer.concat([preFile, fileBuffer, postFile]);

  const importXlsxRes = await api(`/projects/${projectId}/form/import-xlsform/`, token, {
    method: 'POST',
    isFormData: true,
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
    },
    body: multipartBody
  });

  assert(importXlsxRes.status === 200, `Import .xlsx failed: ${JSON.stringify(importXlsxRes.body)}`);
  assert(importXlsxRes.body.valid === true, 'Import result must be valid');
  assert(importXlsxRes.body.questionCount === 14, `Expected 14 questions, got ${importXlsxRes.body.questionCount}`);
  assert(importXlsxRes.body.choiceListCount === 4, `Expected 4 choice lists, got ${importXlsxRes.body.choiceListCount}`);
  console.log(`✅ PASS: .xlsx file imported: ${importXlsxRes.body.questionCount} questions, ${importXlsxRes.body.choiceListCount} choice lists`);

  // 5. Verify PostgreSQL database state
  console.log('\n[*] Step 5: Verifying FormAsset in PostgreSQL has all parsed questions and choiceLists...');
  const formRes = await api(`/projects/${projectId}/form/`, token);
  assert(formRes.status === 200, 'Failed to fetch form schema');
  assert(formRes.body.questions.length === 14, `DB questions count expected 14, got ${formRes.body.questions.length}`);
  assert(Object.keys(formRes.body.choiceLists).length === 4, 'DB choiceLists count expected 4');
  assert(formRes.body.choiceLists.yesno.length === 2, 'yesno list has 2 options');
  assert(formRes.body.choiceLists.crops.length === 2, 'crops list has 2 options');
  console.log('✅ PASS: PostgreSQL FormAsset contains exact parsed questions and choiceLists');

  // 6. Test CSV XLSForm Import with mode='append'
  console.log('\n[*] Step 6: Testing CSV format import with mode="append"...');
  const sampleCsv = `type,name,label,hint,required,relevant,constraint
text,respondent_id,Mã định danh đối tượng khảo sát,Nhập mã 6 chữ số,yes,,
select_one yes_no,participated_before,Từng tham gia dự án trước đây chưa?,Chọn Có hoặc Không,yes,,
decimal,monthly_income,Thu nhập bình quân hộ (triệu VNĐ),,no,,. >= 0
geopoint,survey_gps,Tọa độ GPS điểm khảo sát,,yes,,`;

  const appendRes = await api(`/projects/${projectId}/form/import-xlsform/`, token, {
    method: 'POST',
    body: JSON.stringify({
      content: sampleCsv,
      mode: 'append',
      filename: 'extra_survey.csv'
    })
  });

  assert(appendRes.status === 200, `CSV append failed: ${JSON.stringify(appendRes.body)}`);
  assert(appendRes.body.valid === true, 'CSV import must be valid');
  assert(appendRes.body.questionCount === 4, `Expected 4 new questions, got ${appendRes.body.questionCount}`);

  // Verify total count in DB is 14 + 4 = 18
  const formAfterAppend = await api(`/projects/${projectId}/form/`, token);
  assert(formAfterAppend.body.questions.length === 18, `Expected 18 questions after append, got ${formAfterAppend.body.questions.length}`);
  console.log(`✅ PASS: CSV appended successfully! Total questions in DB: ${formAfterAppend.body.questions.length}`);

  // 7. Test Error Handling (Invalid CSV / Missing type column)
  console.log('\n[*] Step 7: Testing error handling for invalid format...');
  const invalidCsv = `foo,bar,baz\n1,2,3`;
  const errRes = await api(`/projects/${projectId}/form/import-xlsform/`, token, {
    method: 'POST',
    body: JSON.stringify({
      content: invalidCsv,
      mode: 'replace',
      filename: 'invalid.csv'
    })
  });
  assert(errRes.status === 400, 'Must return HTTP 400 for invalid XLSForm');
  assert(errRes.body.valid === false, 'Result must be invalid');
  console.log('✅ PASS: Invalid XLSForm rejected with HTTP 400 and validation error message');

  // Clean up local temp file
  if (fs.existsSync(localXlsx)) fs.unlinkSync(localXlsx);

  console.log('\n==============================================================================');
  console.log(' 🎉 ALL XLSFORM IMPORT TESTS PASSED (100%)');
  console.log('==============================================================================');
}

run().catch((err) => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
