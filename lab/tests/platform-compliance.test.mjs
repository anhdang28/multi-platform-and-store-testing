import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditAppleAppStore,
  auditGooglePlayStore,
  auditSmartTvFocusGraph,
  auditResponsiveAndMobileWeb
} from '../compliance-checker.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const fixturesDir = path.resolve(__dirname, '../fixtures');

function loadFixture(fileName) {
  const fullPath = path.join(fixturesDir, fileName);
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function getCodes(result) {
  return result.violations.map((v) => v.code).sort();
}

// ============================================================================
// Apple App Store Compliance (PLAT-01 .. PLAT-04)
// ============================================================================

test('PLAT-01: [Dual-Proof] Apple App Store failing fixture triggers all 7 blocker/high violation codes', () => {
  const manifest = loadFixture('minishop-ios-failing.json');
  const result = auditAppleAppStore(manifest);

  assert.equal(result.passed, false);
  assert.deepEqual(getCodes(result), [
    'IOS-2.1-COMPLETENESS',
    'IOS-3.1.1-IAP',
    'IOS-4.8-SIWA',
    'IOS-5.1.1V-DELETION',
    'IOS-ATT-ORDER',
    'IOS-NUTRITION-PARITY',
    'IOS-PRIVACY-MANIFEST'
  ]);
});

test('PLAT-02: [Dual-Proof] Apple App Store passing fixture passes with 0 violations', () => {
  const manifest = loadFixture('minishop-ios-passing.json');
  const result = auditAppleAppStore(manifest);

  assert.equal(result.passed, true);
  assert.deepEqual(result.violations, []);
});

test('PLAT-03: [Boundary] Apple Privacy Manifest present but 1 Required Reason API undeclared fails IOS-PRIVACY-MANIFEST', () => {
  const base = loadFixture('minishop-ios-passing.json');
  const failing = {
    ...base,
    usedRequiredReasonApis: [
      ...base.usedRequiredReasonApis,
      'NSPrivacyAccessedAPICategorySystemBootTime'
    ]
  };

  const failResult = auditAppleAppStore(failing);
  assert.equal(failResult.passed, false);
  assert.deepEqual(getCodes(failResult), ['IOS-PRIVACY-MANIFEST']);

  const fixed = {
    ...failing,
    declaredRequiredReasonApis: [
      ...failing.declaredRequiredReasonApis,
      'NSPrivacyAccessedAPICategorySystemBootTime'
    ]
  };
  const passResult = auditAppleAppStore(fixed);
  assert.equal(passResult.passed, true);
  assert.equal(passResult.violations.length, 0);
});

test('PLAT-04: [Boundary] Apple bundled third-party SDK collecting undeclared data type fails IOS-NUTRITION-PARITY', () => {
  const base = loadFixture('minishop-ios-passing.json');
  const withLeakySdk = {
    ...base,
    bundledSdks: [
      ...base.bundledSdks,
      {
        name: 'Wallet ABC Referral SDK',
        collectedDataTypes: ['coarse_location']
      }
    ]
  };

  const result = auditAppleAppStore(withLeakySdk);
  assert.equal(result.passed, false);
  assert.deepEqual(getCodes(result), ['IOS-NUTRITION-PARITY']);
  assert.match(result.violations[0].message, /coarse_location/);
});

// ============================================================================
// Google Play Store & Android Vitals Compliance (PLAT-05 .. PLAT-08)
// ============================================================================

test('PLAT-05: [Dual-Proof] Google Play failing fixture triggers all 9 policy & Vitals violation codes', () => {
  const manifest = loadFixture('minishop-android-failing.json');
  const result = auditGooglePlayStore(manifest);

  assert.equal(result.passed, false);
  assert.deepEqual(getCodes(result), [
    'GP-16KB-PAGES',
    'GP-ACCOUNT-DELETION',
    'GP-CLOSED-TESTING',
    'GP-DATA-SAFETY-PARITY',
    'GP-EDGE-TO-EDGE',
    'GP-RELEASE-HYGIENE',
    'GP-TARGET-SDK',
    'GP-VITALS-ANR',
    'GP-VITALS-CRASH'
  ]);
});

test('PLAT-06: [Dual-Proof] Google Play passing fixture passes with 0 violations', () => {
  const manifest = loadFixture('minishop-android-passing.json');
  const result = auditGooglePlayStore(manifest);

  assert.equal(result.passed, true);
  assert.deepEqual(result.violations, []);
});

test('PLAT-07: [Boundary] Android Vitals crash rate (1.09% vs 1.08%) and ANR rate (0.47% vs 0.46%) exact thresholds', () => {
  const base = loadFixture('minishop-android-passing.json');

  const crashAtThreshold = auditGooglePlayStore({ ...base, userPerceivedCrashRatePct: 1.09 });
  assert.equal(crashAtThreshold.passed, false);
  assert.deepEqual(getCodes(crashAtThreshold), ['GP-VITALS-CRASH']);

  const crashBelowThreshold = auditGooglePlayStore({ ...base, userPerceivedCrashRatePct: 1.08 });
  assert.equal(crashBelowThreshold.passed, true);

  const anrAtThreshold = auditGooglePlayStore({ ...base, userPerceivedAnrRatePct: 0.47 });
  assert.equal(anrAtThreshold.passed, false);
  assert.deepEqual(getCodes(anrAtThreshold), ['GP-VITALS-ANR']);

  const anrBelowThreshold = auditGooglePlayStore({ ...base, userPerceivedAnrRatePct: 0.46 });
  assert.equal(anrBelowThreshold.passed, true);
});

test('PLAT-08: [Boundary] Google Play Closed Testing Gate (12 testers x 13 days fails vs 12 testers x 14 days passes)', () => {
  const base = loadFixture('minishop-android-passing.json');

  const thirteenDays = auditGooglePlayStore({
    ...base,
    accountType: 'personal_new',
    closedTestTesters: 12,
    closedTestContinuousDays: 13
  });
  assert.equal(thirteenDays.passed, false);
  assert.deepEqual(getCodes(thirteenDays), ['GP-CLOSED-TESTING']);

  const fourteenDays = auditGooglePlayStore({
    ...base,
    accountType: 'personal_new',
    closedTestTesters: 12,
    closedTestContinuousDays: 14
  });
  assert.equal(fourteenDays.passed, true);

  const orgAccountExempt = auditGooglePlayStore({
    ...base,
    accountType: 'organization',
    closedTestTesters: 0,
    closedTestContinuousDays: 0
  });
  assert.equal(orgAccountExempt.passed, true);
});

// ============================================================================
// Smart TV 10-Foot UI & D-Pad Focus Graph (PLAT-09 .. PLAT-11)
// ============================================================================

test('PLAT-09: [Dual-Proof] Smart TV failing focus graph catches overscan, broken edge, unreachable node, focus trap, and missing QR login', () => {
  const screen = loadFixture('minishop-tv-focus-failing.json');
  const result = auditSmartTvFocusGraph(screen);

  assert.equal(result.passed, false);
  assert.equal(result.totalNodes, 5);
  assert.equal(result.reachableCount, 4);
  assert.deepEqual(getCodes(result), [
    'TV-AUTH-QR-SECOND-SCREEN',
    'TV-BROKEN-EDGE',
    'TV-FOCUS-TRAP',
    'TV-OVERSCAN-SAFE-AREA',
    'TV-UNREACHABLE-NODE'
  ]);
});

test('PLAT-10: [Dual-Proof] Smart TV passing focus graph visits 100% of nodes via BFS with 0 violations', () => {
  const screen = loadFixture('minishop-tv-focus-passing.json');
  const result = auditSmartTvFocusGraph(screen);

  assert.equal(result.passed, true);
  assert.equal(result.totalNodes, 6);
  assert.equal(result.reachableCount, 6);
  assert.deepEqual(result.violations, []);
});

test('PLAT-11: [Boundary] Smart TV broken directional edge & self-loop focus trap are detected deterministically', () => {
  const brokenEdgeScreen = {
    screenName: 'MiniShop TV Voucher Overlay',
    overscanMarginPct: 5,
    initialFocusId: 'btn-apply',
    hasLoginFlow: false,
    supportsQrOrDeviceCodeLogin: false,
    nodes: [
      {
        id: 'btn-apply',
        right: 'btn-close',
        down: 'non-existent-node',
        backTarget: 'btn-close',
        exitsAppWithConfirm: false
      },
      {
        id: 'btn-close',
        left: 'btn-apply',
        backTarget: null,
        exitsAppWithConfirm: true
      }
    ]
  };

  const brokenResult = auditSmartTvFocusGraph(brokenEdgeScreen);
  assert.equal(brokenResult.passed, false);
  assert.equal(brokenResult.reachableCount, 2);
  assert.deepEqual(getCodes(brokenResult), ['TV-BROKEN-EDGE']);

  const selfLoopTrapScreen = {
    screenName: 'MiniShop TV Self-Loop Trap',
    overscanMarginPct: 5,
    initialFocusId: 'node-a',
    hasLoginFlow: false,
    supportsQrOrDeviceCodeLogin: false,
    nodes: [
      { id: 'node-a', right: 'node-trap', exitsAppWithConfirm: true },
      { id: 'node-trap', right: 'node-trap', backTarget: null, exitsAppWithConfirm: false }
    ]
  };

  const trapResult = auditSmartTvFocusGraph(selfLoopTrapScreen);
  assert.equal(trapResult.passed, false);
  assert.deepEqual(getCodes(trapResult), ['TV-FOCUS-TRAP']);
});

// ============================================================================
// Responsive & Mobile Web Ergonomics (PLAT-12 .. PLAT-14)
// ============================================================================

test('PLAT-12: [Dual-Proof] Mobile Web failing fixture triggers all 6 responsive & ergonomic violation codes', () => {
  const audit = loadFixture('minishop-mweb-failing.json');
  const result = auditResponsiveAndMobileWeb(audit);

  assert.equal(result.passed, false);
  assert.deepEqual(getCodes(result), [
    'MWEB-CONTRAST-WCAG',
    'MWEB-DYNAMIC-VIEWPORT',
    'MWEB-HORIZONTAL-OVERFLOW',
    'MWEB-IOS-FONT-ZOOM',
    'MWEB-STATE-ON-ROTATION',
    'MWEB-TOUCH-TARGET'
  ]);
});

test('PLAT-13: [Dual-Proof] Mobile Web passing fixture passes with 0 violations', () => {
  const audit = loadFixture('minishop-mweb-passing.json');
  const result = auditResponsiveAndMobileWeb(audit);

  assert.equal(result.passed, true);
  assert.deepEqual(result.violations, []);
});

test('PLAT-14: [Boundary] iOS Safari input auto-zoom boundary (15px fails MWEB-IOS-FONT-ZOOM vs 16px passes)', () => {
  const base = loadFixture('minishop-mweb-passing.json');

  const zoomFailing = auditResponsiveAndMobileWeb({
    ...base,
    textInputs: [{ id: 'input-voucher-code', label: 'Voucher Code', fontSizePx: 15 }]
  });
  assert.equal(zoomFailing.passed, false);
  assert.deepEqual(getCodes(zoomFailing), ['MWEB-IOS-FONT-ZOOM']);

  const zoomPassing = auditResponsiveAndMobileWeb({
    ...base,
    textInputs: [{ id: 'input-voucher-code', label: 'Voucher Code', fontSizePx: 16 }]
  });
  assert.equal(zoomPassing.passed, true);
  assert.equal(zoomPassing.violations.length, 0);
});
