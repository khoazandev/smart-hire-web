import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { ApiError, getErrorMessage, normalizeApiError } from "../src/shared/lib/api-error.ts";
import { extractListPayload, unwrapApiPayload } from "../src/shared/lib/api-unwrap.ts";

const REPO_ROOT = process.cwd();

function readRepoFile(relPath) {
    return fs.readFileSync(path.join(REPO_ROOT, relPath), "utf8");
}

test("1. normalizeApiError handles backend GlobalExceptionHandler status codes and field errors", () => {
    const validationErr = normalizeApiError(400, {
        code: "VALIDATION_FAILED",
        message: "2 validation error(s)",
        errors: { email: "must be a valid email", password: ["too short"] },
    });
    assert.ok(validationErr instanceof ApiError);
    assert.equal(validationErr.code, "VALIDATION_ERROR");
    assert.equal(validationErr.status, 400);
    assert.deepEqual(validationErr.details, {
        email: ["must be a valid email"],
        password: ["too short"],
    });

    const badReq = normalizeApiError(400, { message: "Invalid stage transition" });
    assert.equal(badReq.code, "BAD_REQUEST");
    assert.equal(badReq.message, "Invalid stage transition");

    assert.equal(normalizeApiError(403).code, "FORBIDDEN");
    assert.equal(normalizeApiError(404).code, "NOT_FOUND");
    assert.equal(normalizeApiError(409).code, "CONFLICT");
    assert.equal(normalizeApiError(413).code, "PAYLOAD_TOO_LARGE");
    assert.equal(normalizeApiError(422).code, "VALIDATION_ERROR");
    assert.equal(normalizeApiError(429).code, "TOO_MANY_REQUESTS");
    assert.equal(normalizeApiError(502).code, "SERVER_ERROR");
    assert.equal(getErrorMessage(normalizeApiError(429)), "Quá nhiều yêu cầu. Vui lòng đợi một lát rồi thử lại.");
});

test("2. unwrapApiPayload & extractListPayload unwrap ApiResponse envelopes and legacy shapes", () => {
    assert.deepEqual(unwrapApiPayload({ success: true, data: { id: 7 } }), { id: 7 });
    assert.deepEqual(unwrapApiPayload({ id: 9 }), { id: 9 });

    assert.deepEqual(extractListPayload({ success: true, data: [{ id: 1 }, { id: 2 }] }), [{ id: 1 }, { id: 2 }]);
    assert.deepEqual(extractListPayload({ content: [{ id: 3 }] }), [{ id: 3 }]);
    assert.deepEqual(extractListPayload([{ id: 4 }]), [{ id: 4 }]);
    assert.deepEqual(extractListPayload(null), []);
});

test("3. Dependencies cleaned up and @types/node aligned to Node 22", () => {
    const pkg = JSON.parse(readRepoFile("package.json"));
    assert.equal(pkg.dependencies.html2canvas, undefined, "Unused html2canvas must be removed");
    assert.equal(pkg.devDependencies["@types/dompurify"], undefined, "Redundant @types/dompurify must be removed");
    assert.match(pkg.devDependencies["@types/node"], /^\^?22\b/, "@types/node should target Node 22");
});

test("4. CI workflows unify on Node 22 and execute lint, test, and build", () => {
    for (const file of [".github/workflows/nextjs.yml", ".github/workflows/node.js.yml"]) {
        const content = readRepoFile(file);
        assert.match(content, /22/, `${file} must use Node 22`);
        assert.doesNotMatch(content, /node-version:\s*["']?20\b/, `${file} must not pin Node 20`);
        assert.match(content, /\bnpm run lint\b/, `${file} must run lint`);
        assert.match(content, /\bnpm test\b/, `${file} must run test`);
        assert.match(content, /\bnpm run build\b/, `${file} must run build`);
    }
});

test("5. Heavy libraries (jspdf, html-to-image, recharts, @dnd-kit) are lazy-loaded", () => {
    const exportPdf = readRepoFile("src/features/cv/utils/export-to-pdf.ts");
    assert.doesNotMatch(exportPdf, /^import\s+.*['"](html-to-image|jspdf)['"]/m);
    assert.match(exportPdf, /import\(['"]html-to-image['"]\)/);
    assert.match(exportPdf, /import\(['"]jspdf['"]\)/);

    const employerDash = readRepoFile("src/app/(dashboard)/employer/dashboard/page.tsx");
    assert.doesNotMatch(employerDash, /from\s+["']recharts["']/);
    assert.match(employerDash, /dynamic\(/);

    const cvBuilderPage = readRepoFile("src/app/(dashboard)/cv-builder/page.tsx");
    assert.match(cvBuilderPage, /dynamic\([\s\S]*CVEditorView/);
});

test("6. Primary route groups define loading/error/not-found boundaries", () => {
    const requiredBoundaries = [
        "src/app/error.tsx",
        "src/app/loading.tsx",
        "src/app/not-found.tsx",
        "src/app/(main)/error.tsx",
        "src/app/(main)/loading.tsx",
        "src/app/(dashboard)/error.tsx",
        "src/app/(dashboard)/loading.tsx",
        "src/app/(dashboard)/not-found.tsx",
        "src/app/(auth)/error.tsx",
        "src/app/(auth)/loading.tsx",
    ];
    for (const rel of requiredBoundaries) {
        assert.ok(fs.existsSync(path.join(REPO_ROOT, rel)), `Missing route boundary: ${rel}`);
    }
});

test("7. Frontend API paths match smart-hire-backend contracts", () => {
    const onboardingApi = readRepoFile("src/features/onboarding/api/onboarding-api.ts");
    assert.doesNotMatch(onboardingApi, /\/v1\/onboarding\//, "Must not double-prefix /v1/onboarding/");
    assert.match(onboardingApi, /\/onboarding\/upload-cv/);
    assert.match(onboardingApi, /\/onboarding\/parse-status\//);
    assert.match(onboardingApi, /\/onboarding\/complete/);

    const applicationApi = readRepoFile("src/features/jobs/api/application-api.ts");
    assert.doesNotMatch(applicationApi, /\/applications\?page=/, "Backend only exposes /applications/me");

    const employerApi = readRepoFile("src/features/employer/api/employer-api.ts");
    assert.match(employerApi, /size:\s*params\.limit/, "Spring Pageable expects size param");
});

test("8. Basic A11y foundations (focus ring, Input label association, icon button aria-label)", () => {
    const globalsCss = readRepoFile("src/app/globals.css");
    assert.match(globalsCss, /:focus-visible/);

    const inputTsx = readRepoFile("src/shared/components/ui/input.tsx");
    assert.match(inputTsx, /htmlFor=\{inputId\}/);
    assert.match(inputTsx, /aria-invalid=/);

    const sortableList = readRepoFile("src/shared/components/ui/sortable-list.tsx");
    assert.match(sortableList, /aria-label=/);
});
