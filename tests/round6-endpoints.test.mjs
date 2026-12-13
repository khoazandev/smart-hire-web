import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const REPO_ROOT = process.cwd();

function readRepoFile(relPath) {
    return fs.readFileSync(path.join(REPO_ROOT, relPath), "utf8");
}

test("1. Admin users page uses real adminUserApi instead of mock data", () => {
    const adminUsersPage = readRepoFile("src/app/(main)/admin/users/page.tsx");
    assert.match(adminUsersPage, /adminUserApi\.list\(/);
    assert.match(adminUsersPage, /adminUserApi\.toggleActive\(/);
    assert.match(adminUsersPage, /adminUserApi\.updateRole\(/);
    assert.match(adminUsersPage, /adminUserApi\.getById\(/);
    assert.doesNotMatch(adminUsersPage, /const mockUsers/);
});

test("2. ResetPasswordForm relies on backend GET /auth/verify-reset-token without 404 bypass", () => {
    const resetForm = readRepoFile("src/features/auth/components/reset-password-form.tsx");
    assert.match(resetForm, /authApi\.verifyResetToken\(token\)/);
    assert.doesNotMatch(resetForm, /error\.status\s*===\s*404/);
});
