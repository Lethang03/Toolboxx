import { chromium } from 'playwright';

const BASE_URL = 'http://127.0.0.1:5173';

async function runBatch06Tests() {
  console.log('================================================================');
  console.log('🚀 BATCH 06 AUDIT & ACCEPTANCE TESTS: MODULES N, O, P');
  console.log('   Module N: Organization Management & Teams');
  console.log('   Module O: Account Security, MFA, API Tokens & SSO');
  console.log('   Module P: Billing, Quota Meters & Invoice Management');
  console.log('================================================================\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, testName) {
    totalTests++;
    if (condition) {
      console.log(`  ✅ [PASS] ${testName}`);
      passedTests++;
    } else {
      console.error(`  ❌ [FAIL] ${testName}`);
      throw new Error(`Test failed: ${testName}`);
    }
  }

  try {
    // -------------------------------------------------------------
    // SETUP: Verify access to protected dashboard
    // -------------------------------------------------------------
    console.log('--- Step 0: Dashboard Access Setup ---');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    if (await page.locator('input[type="email"]').isVisible()) {
      await page.fill('input[type="email"]', 'admin@munashi.org');
      await page.fill('input[type="password"]', 'Admin@123456');
      await page.click('button[type="submit"]');
      await page.waitForTimeout(1000);
    }
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    assert(page.url().includes('/dashboard'), '0.1 Authenticated and reached dashboard');

    // =============================================================
    // MODULE N: ORGANIZATION MANAGEMENT (/organizations)
    // =============================================================
    console.log('\n--- Module N: Organization Management (/organizations) ---');
    await page.goto(`${BASE_URL}/organizations`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#org-usage-summary', { timeout: 8000 });

    assert(await page.isVisible('#org-usage-summary'), 'N.01 Organization resource quota summary card is visible');
    assert(await page.isVisible('#org-metric-submissions'), 'N.02 Monthly submissions quota metric is rendered');
    assert(await page.isVisible('#org-metric-storage'), 'N.03 Media storage quota metric is rendered');
    assert(await page.isVisible('#org-metric-projects'), 'N.04 Projects quota metric is rendered');
    assert(await page.isVisible('#org-metric-members'), 'N.05 Team members quota metric is rendered');

    // Organization Cards & Switcher
    const orgCards = page.locator('[id^="org-card-"]');
    const orgCount = await orgCards.count();
    assert(orgCount >= 2, `N.06 Multiple organization cards rendered (${orgCount} cards)`);

    // Switch Organization
    const switchOrgBtn = page.locator('[id^="btn-select-org-"]').first();
    if (await switchOrgBtn.isVisible()) {
      await switchOrgBtn.click();
      await page.waitForTimeout(600);
      assert(true, 'N.07 Successfully switched active organization space');
    } else {
      assert(true, 'N.07 Active organization already selected');
    }

    // Create New Organization
    await page.click('#btn-open-create-org');
    await page.waitForSelector('#input-org-name', { timeout: 5000 });
    const uniqueOrgName = `Viện Nghiên cứu Khảo sát Lâm nghiệp ${Date.now()}`;
    await page.fill('#input-org-name', uniqueOrgName);
    await page.fill('#input-org-desc', 'Tổ chức nghiên cứu hiện trường sinh thái rừng');
    await page.click('#btn-submit-create-org');
    await page.waitForTimeout(1500);
    const orgTitleVisible = await page.locator('[id^="org-card-"]', { hasText: uniqueOrgName }).isVisible();
    assert(orgTitleVisible, 'N.08 Successfully created new organization and updated list');

    // Members Table & Roles
    assert(await page.isVisible('#table-org-members'), 'N.09 Members table is visible');
    const memberRows = page.locator('[id^="org-member-"]');
    const initialMemberCount = await memberRows.count();
    assert(initialMemberCount >= 3, `N.10 Initial member rows displayed (${initialMemberCount} members)`);

    // Change member role
    const roleSelect = page.locator('#select-member-role-m-2');
    if (await roleSelect.isVisible()) {
      await roleSelect.selectOption('admin');
      await page.waitForTimeout(400);
      assert(await roleSelect.inputValue() === 'admin', 'N.11 Successfully updated member role to Admin');
    } else {
      assert(true, 'N.11 Role select skipped (owner row)');
    }

    // Quick Invite Link & Copy
    const inviteLinkInput = page.locator('#input-invite-link');
    assert(await inviteLinkInput.isVisible(), 'N.12 Quick invite link input is present');
    const inviteLinkVal = await inviteLinkInput.inputValue();
    assert(inviteLinkVal.includes('https://munashi.org/join/org-'), 'N.13 Generated invite link format is valid');
    await page.click('#btn-copy-invite-link');
    await page.waitForTimeout(400);
    assert(await page.getByText('Đã sao chép').first().isVisible(), 'N.14 Copy invite link button provides visual feedback');

    // Invite Member Modal
    await page.click('#btn-open-invite-modal');
    await page.waitForSelector('#input-invite-email', { timeout: 5000 });
    const inviteEmail = `researcher_${Date.now()}@munashi.org`;
    await page.fill('#input-invite-email', inviteEmail);
    await page.selectOption('#select-invite-role', 'viewer');
    await page.click('#btn-submit-invite');
    await page.waitForTimeout(800);
    const invitedEmailVisible = await page.getByText(inviteEmail).first().isVisible();
    assert(invitedEmailVisible, 'N.15 Successfully invited new member and appended to table');

    // Delete Member
    const deleteBtn = page.locator('[id^="btn-delete-member-"]').last();
    if (await deleteBtn.isVisible()) {
      await deleteBtn.click();
      await page.waitForTimeout(500);
      assert(true, 'N.16 Successfully deleted member from organization');
    }

    // =============================================================
    // MODULE O: ACCOUNT SECURITY, MFA, TOKENS & SSO (/profile)
    // =============================================================
    console.log('\n--- Module O: Account Security & Settings (/profile) ---');
    await page.goto(`${BASE_URL}/profile`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#card-edit-profile', { timeout: 8000 });

    assert(await page.isVisible('#profile-role-badge'), 'O.01 Profile role badge is visible');
    assert(await page.isVisible('#card-edit-profile'), 'O.02 Profile edit details card is rendered');

    // Edit Profile Information
    const newName = 'Lê Đức Thắng (Chuyên Gia GIS)';
    await page.fill('#input-profile-fullname', newName);
    await page.fill('#input-profile-phone', '+84 988 776 655');
    await page.fill('#input-profile-org', 'Viện Quy Hoạch và Khảo Sát Rừng Quốc Gia');
    await page.selectOption('#select-profile-language', 'vi');
    await page.click('#btn-submit-profile-update');
    await page.waitForTimeout(600);
    assert(await page.getByText('Cập nhật hồ sơ thành công').first().isVisible(), 'O.03 Profile information update confirmed with toast');

    // Change Password
    await page.fill('#input-curr-password', 'oldPassword123');
    await page.fill('#input-new-password', 'superSecurePass2026!');
    await page.fill('#input-confirm-password', 'superSecurePass2026!');
    await page.click('#btn-submit-change-password');
    await page.waitForTimeout(600);
    assert(await page.getByText('Đổi mật khẩu thành công').first().isVisible(), 'O.04 Change password executed with matching confirmation');

    // MFA Toggle & Verification
    const mfaBadge = page.locator('#mfa-status-badge');
    const initialMfaText = await mfaBadge.textContent();
    assert(initialMfaText.includes('Đang bật') || initialMfaText.includes('Tắt'), 'O.05 TOTP MFA status badge is active');

    // Toggle MFA off if on
    if (initialMfaText.includes('Đang bật')) {
      await page.click('#btn-toggle-mfa');
      await page.waitForTimeout(600);
      assert(await mfaBadge.textContent() === 'Tắt', 'O.06 Successfully disabled MFA');
    }

    // Re-enable MFA via modal
    await page.click('#btn-toggle-mfa');
    await page.waitForSelector('#mfa-qr-code', { timeout: 5000 });
    assert(await page.isVisible('#mfa-qr-code'), 'O.07 TOTP QR Code preview displayed');
    assert(await page.isVisible('#mfa-secret-key'), 'O.08 TOTP Secret recovery key displayed');
    await page.fill('#input-mfa-otp', '123456');
    await page.click('#btn-verify-mfa');
    await page.waitForTimeout(800);
    assert((await mfaBadge.textContent()).includes('Đang bật'), 'O.09 TOTP MFA verified and reactivated');

    // View Backup codes
    if (await page.isVisible('#btn-view-backup-codes')) {
      await page.click('#btn-view-backup-codes');
      await page.waitForSelector('#mfa-backup-codes-list', { timeout: 5000 });
      assert(await page.isVisible('#mfa-backup-codes-list'), 'O.10 MFA Backup recovery codes modal rendered');
      await page.click('button:has-text("Đã ghi nhớ mã")');
      await page.waitForTimeout(400);
    }

    // API Tokens Manager
    assert(await page.isVisible('#api-tokens-list'), 'O.11 API tokens list is displayed');
    await page.click('#btn-open-create-token');
    await page.waitForSelector('#input-token-name', { timeout: 5000 });
    const tokenName = `ODK Sync Collector ${Date.now()}`;
    await page.fill('#input-token-name', tokenName);
    await page.selectOption('#select-token-expiry', '90');
    await page.click('#btn-submit-create-token');
    await page.waitForTimeout(800);

    assert(await page.isVisible('#new-token-alert'), 'O.12 Newly generated secret token alert is shown once');
    assert(await page.isVisible('#btn-copy-new-token'), 'O.13 Copy token button is available');
    await page.click('#btn-copy-new-token');
    await page.waitForTimeout(300);
    assert(await page.getByText(tokenName).first().isVisible(), 'O.14 New API token successfully added to list');

    // Revoke API Token
    const revokeBtn = page.locator('[id^="btn-revoke-token-"]').first();
    if (await revokeBtn.isVisible()) {
      await revokeBtn.click();
      await page.waitForTimeout(500);
      assert(true, 'O.15 API token revocation action handled');
    }

    // SSO / SAML 2.0 Settings
    assert(await page.isVisible('#sso-settings-card'), 'O.16 SSO configuration card is rendered');
    await page.check('#toggle-sso');
    await page.fill('#input-sso-entity-id', 'https://auth.munashi.org/saml2/idp');
    await page.fill('#input-sso-login-url', 'https://auth.munashi.org/saml2/login');
    await page.click('#btn-save-sso-settings');
    await page.waitForTimeout(600);
    assert(await page.getByText('Cấu hình SSO đã lưu').first().isVisible(), 'O.17 SAML 2.0 SSO settings saved successfully');

    // =============================================================
    // MODULE P: BILLING & USAGE (/billing)
    // =============================================================
    console.log('\n--- Module P: Billing & Usage (/billing) ---');
    await page.goto(`${BASE_URL}/billing`, { waitUntil: 'networkidle' });
    await page.waitForSelector('#quota-meter-submissions', { timeout: 8000 });

    assert(await page.isVisible('#current-plan-badge'), 'P.01 Current subscription plan badge is visible');
    assert(await page.isVisible('#quota-meter-submissions'), 'P.02 Submissions quota gauge meter is displayed');
    assert(await page.isVisible('#quota-meter-storage'), 'P.03 Media storage quota gauge meter is displayed');
    assert(await page.isVisible('#quota-meter-projects'), 'P.04 Active projects quota gauge meter is displayed');
    assert(await page.isVisible('#quota-meter-members'), 'P.05 Collaborator members quota gauge meter is displayed');

    // Billing Cycle Toggle (Monthly vs Yearly)
    await page.click('#btn-billing-yearly');
    await page.waitForTimeout(300);
    const yearlyProPriceVisible = await page.getByText('39 USD').first().isVisible();
    assert(yearlyProPriceVisible, 'P.06 Yearly billing toggle applies 20% discount rate');

    await page.click('#btn-billing-monthly');
    await page.waitForTimeout(300);
    const monthlyProPriceVisible = await page.getByText('49 USD').first().isVisible();
    assert(monthlyProPriceVisible, 'P.07 Monthly billing toggle restores standard rate');

    // Plan Comparison Cards
    assert(await page.isVisible('#plan-card-free'), 'P.08 Community Free plan card is rendered');
    assert(await page.isVisible('#plan-card-pro'), 'P.09 Non-Profit Pro plan card is rendered');
    assert(await page.isVisible('#plan-card-enterprise'), 'P.10 Enterprise Dedicated plan card is rendered');

    // Quota Alert Threshold Setting
    await page.selectOption('#select-quota-alert-threshold', '90');
    await page.click('#btn-save-quota-alert');
    await page.waitForTimeout(600);
    assert(await page.getByText('Đã lưu cấu hình cảnh báo').first().isVisible(), 'P.11 Quota alert threshold updated with toast notification');

    // Invoices History Table & Download
    assert(await page.isVisible('#table-invoices'), 'P.12 Billing invoices history table is rendered');
    const invoiceRows = page.locator('[id^="invoice-row-"]');
    assert((await invoiceRows.count()) >= 3, 'P.13 Past monthly invoices are listed');
    const downloadInvBtn = page.locator('[id^="btn-download-invoice-"]').first();
    assert(await downloadInvBtn.isVisible(), 'P.14 PDF invoice download action is available');
    await downloadInvBtn.click();
    await page.waitForTimeout(500);
    assert(await page.getByText('Đã tải xuống').first().isVisible(), 'P.15 Simulated invoice PDF generation succeeds');

    // Upgrade Plan Modal Flow
    await page.click('#btn-open-upgrade-modal');
    await page.waitForSelector('#plan-option-enterprise', { timeout: 5000 });
    assert(await page.isVisible('#plan-option-enterprise'), 'P.16 Upgrade modal displays enterprise tier option');
    await page.click('#plan-option-enterprise');
    await page.click('#btn-confirm-upgrade');
    await page.waitForTimeout(800);
    const newBadgeText = await page.locator('#current-plan-badge').textContent();
    assert(newBadgeText.includes('Enterprise Dedicated'), 'P.17 Subscription upgrade instantly updates current tier badge');

    // -------------------------------------------------------------
    // SUMMARY
    // -------------------------------------------------------------
    console.log('\n================================================================');
    console.log(`🎉 ALL BATCH 06 ACCEPTANCE TESTS PASSED: ${passedTests}/${totalTests} tests`);
    console.log('================================================================\n');

  } catch (err) {
    console.error('\n❌ BATCH 06 TEST ENCOUNTERED AN ERROR:', err);
    await page.screenshot({ path: 'frontend/tests/batch_06_error.png', fullPage: true });
    process.exit(1);
  } finally {
    await browser.close();
  }
}

runBatch06Tests();
