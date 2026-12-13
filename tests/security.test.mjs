import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
    ACCESS_TOKEN_KEY,
    REFRESH_TOKEN_KEY,
    SESSION_COOKIE_MAX_AGE_SECONDS,
    SESSION_COOKIE_NAME,
    buildClearSessionCookieString,
    buildSessionCookieString,
    extractOAuthTokens,
    tokenStorage,
} from "../src/features/auth/lib/token-storage.ts";
import { getSafeRedirectPath } from "../src/shared/utils/sanitize.ts";

const REPO_ROOT = process.cwd();

function readRepoFile(relPath) {
    return fs.readFileSync(path.join(REPO_ROOT, relPath), "utf8");
}

test("1. admin-login page has no prefilled admin credentials", () => {
    const content = readRepoFile("src/app/(auth)/admin-login/page.tsx");
    assert.match(content, /defaultValues:\s*\{\s*email:\s*""\s*,\s*password:\s*""\s*,?\s*\}/);
    assert.doesNotMatch(content, /email:\s*["']admin@smarthire\.ai["']/i);
    assert.doesNotMatch(content, /password:\s*["']password["']/i);
});

test("2. getSafeRedirectPath allows safe internal paths and blocks open redirects", () => {
    // Valid internal paths
    assert.equal(getSafeRedirectPath("/dashboard", "/fallback"), "/dashboard");
    assert.equal(getSafeRedirectPath("/admin/users?page=2#top", "/fallback"), "/admin/users?page=2#top");
    assert.equal(getSafeRedirectPath("/smart-hire-web/dashboard", "/fallback"), "/dashboard");
    assert.equal(getSafeRedirectPath("/smart-hire-web", "/fallback"), "/");

    // Malicious / external / protocol-relative / backslash / basePath-bypass paths
    const unsafeInputs = [
        null,
        undefined,
        "",
        "   ",
        "https://evil.example/phish",
        "http://evil.example",
        "//evil.example",
        "///evil.example",
        " //evil.example",
        "/\\evil.example",
        "\\/evil.example",
        "/dashboard\\evil",
        "/smart-hire-web//evil.example",
        "/smart-hire-web/\\evil.example",
        "javascript:alert(1)",
        "data:text/html,<script>alert(1)</script>",
        "/dashboard\r\nSet-Cookie: a=b",
        "dashboard",
    ];

    for (const input of unsafeInputs) {
        assert.equal(
            getSafeRedirectPath(input, "/dashboard"),
            "/dashboard",
            `Expected unsafe redirect ${JSON.stringify(input)} to fall back`
        );
    }
});

test("2b. auth login and OAuth callback pages sanitize redirects", () => {
    for (const file of [
        "src/app/(auth)/admin-login/page.tsx",
        "src/features/auth/components/login-form.tsx",
        "src/app/oauth/github-success/page.tsx",
        "src/app/auth/callback/page.tsx",
    ]) {
        const content = readRepoFile(file);
        assert.match(content, /getSafeRedirectPath/, `${file} must use getSafeRedirectPath`);
    }
});

test("3. OAuth GitHub exchange extracts tokens and scrubs URL", () => {
    assert.deepEqual(
        extractOAuthTokens({ data: { accessToken: "acc-1", refreshToken: "ref-1" } }),
        { accessToken: "acc-1", refreshToken: "ref-1" }
    );
    assert.deepEqual(
        extractOAuthTokens({ data: { access_token: "acc-2", refresh_token: "ref-2" } }),
        { accessToken: "acc-2", refreshToken: "ref-2" }
    );
    assert.deepEqual(
        extractOAuthTokens({ accessToken: "acc-3", refreshToken: "ref-3" }),
        { accessToken: "acc-3", refreshToken: "ref-3" }
    );
    assert.equal(extractOAuthTokens({ data: { accessToken: "only-access" } }), null);
    assert.equal(extractOAuthTokens(null), null);

    const authApi = readRepoFile("src/features/auth/api/auth-api.ts");
    assert.match(authApi, /exchangeOAuthCode[\s\S]*\/auth\/oauth\/exchange/);

    const apiClient = readRepoFile("src/shared/lib/api-client.ts");
    assert.match(apiClient, /\/auth\/oauth\/exchange/);

    const githubSuccess = readRepoFile("src/app/oauth/github-success/page.tsx");
    assert.match(githubSuccess, /exchangeOAuthCode/);
    assert.match(githubSuccess, /window\.history\.replaceState\(/);
    assert.match(githubSuccess, /access_token/);
});

test("4. Session cookie uses Secure + SameSite=Lax + short max-age and access token stays out of localStorage", () => {
    assert.ok(SESSION_COOKIE_MAX_AGE_SECONDS <= 1800, "Session cookie max-age must be short-lived (<= 30 min)");

    const secureCookie = buildSessionCookieString("candidate", false, true);
    assert.match(secureCookie, new RegExp(`^${SESSION_COOKIE_NAME}=`));
    assert.match(secureCookie, /SameSite=Lax/);
    assert.match(secureCookie, /; Secure/);
    assert.match(secureCookie, new RegExp(`max-age=${SESSION_COOKIE_MAX_AGE_SECONDS}`));
    assert.doesNotMatch(secureCookie, /accessToken|refreshToken|Bearer/i);

    const clearedCookie = buildClearSessionCookieString(true);
    assert.match(clearedCookie, /max-age=0/);
    assert.match(clearedCookie, /SameSite=Lax/);
    assert.match(clearedCookie, /; Secure/);

    // Verify tokenStorage keeps accessToken in sessionStorage/memory, not localStorage
    const makeStore = () => {
        const map = new Map();
        return {
            getItem: (k) => map.get(k) ?? null,
            setItem: (k, v) => { map.set(k, v); },
            removeItem: (k) => { map.delete(k); },
        };
    };

    const mockLocal = makeStore();
    const mockSession = makeStore();
    const g = globalThis;
    const prevWindow = g.window;
    const prevLocal = g.localStorage;
    const prevSession = g.sessionStorage;

    try {
        g.window = { location: { protocol: "https:" } };
        g.localStorage = mockLocal;
        g.sessionStorage = mockSession;

        // Pre-seed legacy access token in localStorage
        mockLocal.setItem(ACCESS_TOKEN_KEY, "legacy-acc");
        assert.equal(tokenStorage.getAccessToken(), "legacy-acc");
        assert.equal(mockLocal.getItem(ACCESS_TOKEN_KEY), null, "Legacy access token should be migrated out of localStorage");
        assert.equal(mockSession.getItem(ACCESS_TOKEN_KEY), "legacy-acc");

        tokenStorage.setTokens("new-acc", "new-ref");
        assert.equal(tokenStorage.getAccessToken(), "new-acc");
        assert.equal(mockLocal.getItem(ACCESS_TOKEN_KEY), null, "Access token must not be written to localStorage");
        assert.equal(mockSession.getItem(ACCESS_TOKEN_KEY), "new-acc");
        assert.equal(mockLocal.getItem(REFRESH_TOKEN_KEY), "new-ref");

        tokenStorage.clearTokens();
        assert.equal(tokenStorage.getAccessToken(), null);
        assert.equal(tokenStorage.getRefreshToken(), null);
    } finally {
        g.window = prevWindow;
        g.localStorage = prevLocal;
        g.sessionStorage = prevSession;
    }
});

test("5. GitHub Actions workflows enforce least privilege, npm ci, SHA pinning, and no placeholder demo URL", () => {
    const workflowDir = path.join(REPO_ROOT, ".github", "workflows");
    const files = fs.readdirSync(workflowDir).filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"));
    assert.ok(files.length >= 2);

    for (const file of files) {
        const content = fs.readFileSync(path.join(workflowDir, file), "utf8");
        assert.match(content, /^permissions:\r?\n\s+contents:\s*read/m, `${file} must declare top-level permissions: contents: read`);
        assert.match(content, /\bnpm ci\b/, `${file} must use npm ci`);
        assert.doesNotMatch(content, /demo\.smarthire\.vn/, `${file} must not contain placeholder demo URL`);

        const usesMatches = [...content.matchAll(/uses:\s*([^\s#]+)/g)];
        assert.ok(usesMatches.length > 0);
        for (const match of usesMatches) {
            const actionRef = match[1];
            assert.match(
                actionRef,
                /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+@[0-9a-f]{40}$/,
                `${file}: action "${actionRef}" must be pinned to a full 40-char commit SHA`
            );
        }
    }

    const nextjsYml = readRepoFile(".github/workflows/nextjs.yml");
    assert.doesNotMatch(
        nextjsYml.split(/\r?\njobs:/)[0],
        /pages:\s*write|id-token:\s*write/,
        "nextjs.yml must not grant pages:write or id-token:write at workflow top level"
    );
    assert.match(
        nextjsYml,
        /deploy:\r?\n\s+permissions:\r?\n\s+pages:\s*write\r?\n\s+id-token:\s*write/,
        "nextjs.yml must scope pages:write and id-token:write only to deploy job"
    );
});
