/**
 * Automated Cross-Platform & Store Compliance Auditors
 * Simulated Domain: MiniShop <-> Wallet ABC
 * Runtime: Node.js 22+ built-in standard library (zero external dependencies)
 */

/**
 * Helper to collect all unique data types collected by bundled third-party SDKs.
 * @param {Array<{ name: string, collectedDataTypes?: string[] }>} bundledSdks
 * @returns {Map<string, string[]>} Map of dataType -> SDK names collecting it
 */
function collectSdkDataTypes(bundledSdks = []) {
  const map = new Map();
  for (const sdk of bundledSdks) {
    const sdkName = sdk?.name || 'UnknownSDK';
    const types = Array.isArray(sdk?.collectedDataTypes) ? sdk.collectedDataTypes : [];
    for (const dataType of types) {
      if (!map.has(dataType)) {
        map.set(dataType, []);
      }
      map.get(dataType).push(sdkName);
    }
  }
  return map;
}

/**
 * 1. Audit an iOS release manifest against Apple App Store Review & Privacy guidelines.
 * @param {object} manifest
 * @returns {{ passed: boolean, violations: Array<{ code: string, guideline: string, severity: string, message: string }> }}
 */
export function auditAppleAppStore(manifest) {
  const violations = [];

  // IOS-PRIVACY-MANIFEST: PrivacyInfo.xcprivacy presence & Required Reason API declarations
  const usedApis = Array.isArray(manifest.usedRequiredReasonApis) ? manifest.usedRequiredReasonApis : [];
  const declaredApis = new Set(
    Array.isArray(manifest.declaredRequiredReasonApis) ? manifest.declaredRequiredReasonApis : []
  );
  const missingApis = usedApis.filter((api) => !declaredApis.has(api));

  if (manifest.privacyManifestPresent !== true || missingApis.length > 0) {
    const reasons = [];
    if (manifest.privacyManifestPresent !== true) {
      reasons.push('PrivacyInfo.xcprivacy is missing from the app bundle');
    }
    if (missingApis.length > 0) {
      reasons.push(`undeclared Required Reason APIs: ${missingApis.join(', ')}`);
    }
    violations.push({
      code: 'IOS-PRIVACY-MANIFEST',
      guideline: 'Apple Privacy Manifest & Required Reason API Policy',
      severity: 'blocker',
      message: `Privacy Manifest compliance failed (${reasons.join('; ')}).`
    });
  }

  // IOS-5.1.1V-DELETION: Account creation requires permanent in-app account deletion
  if (manifest.supportsAccountCreation === true) {
    if (manifest.inAppAccountDeletion !== true || manifest.deletionIsPermanent !== true) {
      violations.push({
        code: 'IOS-5.1.1V-DELETION',
        guideline: 'App Store Review Guideline 5.1.1(v)',
        severity: 'blocker',
        message:
          'Apps that support account creation must offer permanent in-app account deletion (temporary deactivation or email-only requests are rejected).'
      });
    }
  }

  // IOS-4.8-SIWA: Third-party social login requires Sign in with Apple
  const socialLogins = Array.isArray(manifest.thirdPartySocialLogins) ? manifest.thirdPartySocialLogins : [];
  if (socialLogins.length > 0 && manifest.supportsSignInWithApple !== true) {
    violations.push({
      code: 'IOS-4.8-SIWA',
      guideline: 'App Store Review Guideline 4.8',
      severity: 'blocker',
      message: `Third-party social logins (${socialLogins.join(', ')}) are enabled without offering Sign in with Apple as an equivalent option.`
    });
  }

  // IOS-3.1.1-IAP: Digital in-app purchases require StoreKit & Restore Purchases
  if (manifest.hasDigitalInAppPurchases === true) {
    if (manifest.hasRestorePurchasesButton !== true || manifest.usesStoreKitForDigitalGoods !== true) {
      violations.push({
        code: 'IOS-3.1.1-IAP',
        guideline: 'App Store Review Guideline 3.1.1',
        severity: 'blocker',
        message:
          'Digital goods/subscriptions must use StoreKit In-App Purchase and expose a working Restore Purchases control.'
      });
    }
  }

  // IOS-ATT-ORDER: App Tracking Transparency purpose string & strict prompt ordering
  if (manifest.usesAppTracking === true) {
    if (manifest.attPurposeStringPresent !== true || manifest.attPromptBeforeTracking !== true) {
      violations.push({
        code: 'IOS-ATT-ORDER',
        guideline: 'App Store Review Guideline 5.1.2 (ATT)',
        severity: 'blocker',
        message:
          'Apps using cross-app tracking must define NSUserTrackingUsageDescription and prompt ATT authorization strictly before any tracking call.'
      });
    }
  }

  // IOS-2.1-COMPLETENESS: IPv6-only NAT64 compatibility, zero placeholder content, demo review credentials
  if (
    manifest.ipv6OnlyCompatible !== true ||
    manifest.containsPlaceholderText !== false ||
    manifest.demoCredentialsProvided !== true
  ) {
    const failedChecks = [];
    if (manifest.ipv6OnlyCompatible !== true) failedChecks.push('IPv6-only compatibility not verified');
    if (manifest.containsPlaceholderText !== false) failedChecks.push('placeholder text detected in UI');
    if (manifest.demoCredentialsProvided !== true) failedChecks.push('App Review demo credentials missing');

    violations.push({
      code: 'IOS-2.1-COMPLETENESS',
      guideline: 'App Store Review Guideline 2.1',
      severity: 'blocker',
      message: `App completeness check failed (${failedChecks.join('; ')}).`
    });
  }

  // IOS-NUTRITION-PARITY: Every bundled SDK's collected data types must be declared in App Privacy Nutrition Labels
  const declaredNutrition = new Set(
    Array.isArray(manifest.appPrivacyNutritionLabels) ? manifest.appPrivacyNutritionLabels : []
  );
  const sdkDataMap = collectSdkDataTypes(manifest.bundledSdks);
  const undeclaredNutrition = [];
  for (const [dataType, sdks] of sdkDataMap.entries()) {
    if (!declaredNutrition.has(dataType)) {
      undeclaredNutrition.push(`${dataType} (via ${sdks.join(', ')})`);
    }
  }
  if (undeclaredNutrition.length > 0) {
    violations.push({
      code: 'IOS-NUTRITION-PARITY',
      guideline: 'App Store Review Guideline 5.1.1 (App Privacy Nutrition Labels)',
      severity: 'high',
      message: `Bundled SDK data collection missing from App Privacy Nutrition Labels: ${undeclaredNutrition.join('; ')}.`
    });
  }

  return {
    passed: violations.length === 0,
    violations
  };
}

/**
 * 2. Audit an Android release manifest against Google Play Store & Android Vitals policies.
 * @param {object} manifest
 * @returns {{ passed: boolean, violations: Array<{ code: string, guideline: string, severity: string, message: string }> }}
 */
export function auditGooglePlayStore(manifest) {
  const violations = [];

  // GP-TARGET-SDK: Must target API level 36+ for new/update submissions
  if (typeof manifest.targetSdk !== 'number' || manifest.targetSdk < 36) {
    violations.push({
      code: 'GP-TARGET-SDK',
      guideline: 'Google Play Target API Level Policy (API 36+)',
      severity: 'blocker',
      message: `targetSdk must be >= 36 for new/update Play Store submissions (received: ${manifest.targetSdk}).`
    });
  }

  // GP-16KB-PAGES: Native libraries (.so) must support 16 KB ELF memory page alignment
  if (manifest.hasNativeLibs === true && manifest.supports16KbPageSize !== true) {
    violations.push({
      code: 'GP-16KB-PAGES',
      guideline: 'Google Play 16 KB Memory Page Size Compatibility',
      severity: 'blocker',
      message: 'App bundles native shared libraries (.so) without verified 16 KB memory page alignment.'
    });
  }

  // GP-EDGE-TO-EDGE: Edge-to-edge system bar / cutout insets verified
  if (manifest.edgeToEdgeInsetsVerified !== true) {
    violations.push({
      code: 'GP-EDGE-TO-EDGE',
      guideline: 'Android Edge-to-Edge Window Insets Policy',
      severity: 'high',
      message: 'Edge-to-edge WindowInsets layout verification has not passed (risk of clipped CTAs under gesture/status bars).'
    });
  }

  // GP-ACCOUNT-DELETION: In-app deletion + HTTPS web deletion URL
  if (manifest.supportsAccountCreation === true) {
    const validWebUrl =
      typeof manifest.webAccountDeletionUrl === 'string' &&
      manifest.webAccountDeletionUrl.startsWith('https://');
    if (manifest.inAppAccountDeletion !== true || !validWebUrl) {
      violations.push({
        code: 'GP-ACCOUNT-DELETION',
        guideline: 'Google Play Account Deletion Requirement',
        severity: 'blocker',
        message:
          'Apps supporting account creation must provide both an in-app deletion path and a public HTTPS web deletion URL.'
      });
    }
  }

  // GP-RELEASE-HYGIENE: HTTPS privacy policy, non-debuggable release build, AAB artifact
  const validPrivacyUrl =
    typeof manifest.privacyPolicyUrl === 'string' &&
    manifest.privacyPolicyUrl.startsWith('https://');
  if (!validPrivacyUrl || manifest.releaseBuildDebuggable !== false || manifest.artifactFormat !== 'aab') {
    const issues = [];
    if (!validPrivacyUrl) issues.push('privacyPolicyUrl must use https://');
    if (manifest.releaseBuildDebuggable !== false) issues.push('release build must set android:debuggable=false');
    if (manifest.artifactFormat !== 'aab') issues.push(`artifactFormat must be 'aab' (received: '${manifest.artifactFormat}')`);
    violations.push({
      code: 'GP-RELEASE-HYGIENE',
      guideline: 'Google Play Release Artifact & Policy Hygiene',
      severity: 'blocker',
      message: `Release hygiene check failed (${issues.join('; ')}).`
    });
  }

  // GP-DATA-SAFETY-PARITY: Bundled SDK collected data types covered in Data Safety Form
  const declaredSafety = new Set(
    Array.isArray(manifest.dataSafetyFormDeclaredTypes) ? manifest.dataSafetyFormDeclaredTypes : []
  );
  const sdkDataMap = collectSdkDataTypes(manifest.bundledSdks);
  const undeclaredSafety = [];
  for (const [dataType, sdks] of sdkDataMap.entries()) {
    if (!declaredSafety.has(dataType)) {
      undeclaredSafety.push(`${dataType} (via ${sdks.join(', ')})`);
    }
  }
  if (undeclaredSafety.length > 0) {
    violations.push({
      code: 'GP-DATA-SAFETY-PARITY',
      guideline: 'Google Play Data Safety Form Parity',
      severity: 'high',
      message: `Bundled SDK data types missing from Google Play Data Safety form: ${undeclaredSafety.join('; ')}.`
    });
  }

  // GP-VITALS-CRASH: User-perceived crash rate strictly below 1.09%
  if (typeof manifest.userPerceivedCrashRatePct !== 'number' || manifest.userPerceivedCrashRatePct >= 1.09) {
    violations.push({
      code: 'GP-VITALS-CRASH',
      guideline: 'Android Vitals Bad Behavior Threshold (Crash Rate < 1.09%)',
      severity: 'blocker',
      message: `User-perceived crash rate (${manifest.userPerceivedCrashRatePct}%) meets or exceeds the 1.09% bad behavior threshold.`
    });
  }

  // GP-VITALS-ANR: User-perceived ANR rate strictly below 0.47%
  if (typeof manifest.userPerceivedAnrRatePct !== 'number' || manifest.userPerceivedAnrRatePct >= 0.47) {
    violations.push({
      code: 'GP-VITALS-ANR',
      guideline: 'Android Vitals Bad Behavior Threshold (ANR Rate < 0.47%)',
      severity: 'blocker',
      message: `User-perceived ANR rate (${manifest.userPerceivedAnrRatePct}%) meets or exceeds the 0.47% bad behavior threshold.`
    });
  }

  // GP-CLOSED-TESTING: Personal new developer accounts require >= 12 testers for >= 14 continuous days
  if (manifest.accountType === 'personal_new') {
    const testersOk = typeof manifest.closedTestTesters === 'number' && manifest.closedTestTesters >= 12;
    const daysOk =
      typeof manifest.closedTestContinuousDays === 'number' && manifest.closedTestContinuousDays >= 14;
    if (!testersOk || !daysOk) {
      violations.push({
        code: 'GP-CLOSED-TESTING',
        guideline: 'Google Play Personal Account Closed Testing Gate',
        severity: 'blocker',
        message: `New personal developer accounts require >= 12 opted-in closed testers for >= 14 continuous days (received: ${manifest.closedTestTesters} testers, ${manifest.closedTestContinuousDays} days).`
      });
    }
  }

  return {
    passed: violations.length === 0,
    violations
  };
}

/**
 * 3. Audit a Smart TV (10-foot UI) D-pad focus graph using BFS reachability & trap detection.
 * @param {object} screen
 * @returns {{ passed: boolean, reachableCount: number, totalNodes: number, violations: Array<{ code: string, guideline: string, severity: string, message: string }> }}
 */
export function auditSmartTvFocusGraph(screen) {
  const violations = [];
  const nodes = Array.isArray(screen.nodes) ? screen.nodes : [];
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const directions = ['up', 'down', 'left', 'right'];

  // TV-OVERSCAN-SAFE-AREA: At least 5% title-safe overscan margin
  if (typeof screen.overscanMarginPct !== 'number' || screen.overscanMarginPct < 5) {
    violations.push({
      code: 'TV-OVERSCAN-SAFE-AREA',
      guideline: 'Smart TV 10-Foot UI Overscan Safe Area (>= 5%)',
      severity: 'high',
      message: `Overscan safe margin must be >= 5% to avoid TV bezel clipping (received: ${screen.overscanMarginPct}%).`
    });
  }

  // TV-BROKEN-EDGE: Every non-null directional edge (and initialFocusId / backTarget) must reference an existing node
  const brokenEdges = [];
  if (!screen.initialFocusId || !nodeMap.has(screen.initialFocusId)) {
    brokenEdges.push(`initialFocusId -> '${screen.initialFocusId}'`);
  }
  for (const node of nodes) {
    for (const dir of directions) {
      const target = node[dir];
      if (target !== undefined && target !== null && !nodeMap.has(target)) {
        brokenEdges.push(`${node.id}.${dir} -> '${target}'`);
      }
    }
    if (node.backTarget !== undefined && node.backTarget !== null && !nodeMap.has(node.backTarget)) {
      brokenEdges.push(`${node.id}.backTarget -> '${node.backTarget}'`);
    }
  }
  if (brokenEdges.length > 0) {
    violations.push({
      code: 'TV-BROKEN-EDGE',
      guideline: 'Smart TV D-Pad Focus Graph Referential Integrity',
      severity: 'blocker',
      message: `Broken directional focus edges detected: ${brokenEdges.join(', ')}.`
    });
  }

  // Real BFS traversal from initialFocusId across directional edges (up, down, left, right)
  const visited = new Set();
  if (screen.initialFocusId && nodeMap.has(screen.initialFocusId)) {
    const queue = [screen.initialFocusId];
    visited.add(screen.initialFocusId);

    while (queue.length > 0) {
      const currentId = queue.shift();
      const currentNode = nodeMap.get(currentId);
      for (const dir of directions) {
        const nextId = currentNode[dir];
        if (nextId && nodeMap.has(nextId) && !visited.has(nextId)) {
          visited.add(nextId);
          queue.push(nextId);
        }
      }
    }
  }

  // TV-UNREACHABLE-NODE: Every interactive node must be reachable via D-pad BFS
  const unreachableIds = nodes.filter((node) => !visited.has(node.id)).map((node) => node.id);
  if (unreachableIds.length > 0) {
    violations.push({
      code: 'TV-UNREACHABLE-NODE',
      guideline: 'Smart TV D-Pad Full Reachability',
      severity: 'blocker',
      message: `Unreachable interactive nodes from initial focus '${screen.initialFocusId}': ${unreachableIds.join(', ')}.`
    });
  }

  // TV-FOCUS-TRAP: Every node must have at least one valid exit (directional edge to another existing node, valid backTarget, or exitsAppWithConfirm)
  const trappedIds = [];
  for (const node of nodes) {
    const hasDirectionalExit = directions.some((dir) => {
      const target = node[dir];
      return Boolean(target && target !== node.id && nodeMap.has(target));
    });
    const hasValidBackTarget = Boolean(
      node.backTarget && node.backTarget !== node.id && nodeMap.has(node.backTarget)
    );
    const hasConfirmExit = node.exitsAppWithConfirm === true;

    if (!hasDirectionalExit && !hasValidBackTarget && !hasConfirmExit) {
      trappedIds.push(node.id);
    }
  }
  if (trappedIds.length > 0) {
    violations.push({
      code: 'TV-FOCUS-TRAP',
      guideline: 'Smart TV Zero Focus Trap Guarantee',
      severity: 'blocker',
      message: `Focus trap detected — nodes have no valid directional, backTarget, or exit-confirm escape path: ${trappedIds.join(', ')}.`
    });
  }

  // TV-AUTH-QR-SECOND-SCREEN: TV login flows must offer QR code or device-code second-screen auth
  if (screen.hasLoginFlow === true && screen.supportsQrOrDeviceCodeLogin !== true) {
    violations.push({
      code: 'TV-AUTH-QR-SECOND-SCREEN',
      guideline: 'Smart TV Second-Screen Authentication UX (QR / Device Code)',
      severity: 'high',
      message:
        'Smart TV screens with authentication must provide QR code or Device Code second-screen login instead of forcing D-pad password typing.'
    });
  }

  return {
    passed: violations.length === 0,
    reachableCount: visited.size,
    totalNodes: nodes.length,
    violations
  };
}

/**
 * 4. Audit Responsive & Mobile Web ergonomics, viewports, rotation resilience, and WCAG contrast.
 * @param {object} audit
 * @returns {{ passed: boolean, violations: Array<{ code: string, guideline: string, severity: string, message: string }> }}
 */
export function auditResponsiveAndMobileWeb(audit) {
  const violations = [];

  // MWEB-TOUCH-TARGET: All interactive controls >= 44x44px (Apple HIG / WCAG 2.5.5)
  const controls = Array.isArray(audit.interactiveControls) ? audit.interactiveControls : [];
  const undersizedControls = controls
    .filter((ctrl) => typeof ctrl.widthPx !== 'number' || typeof ctrl.heightPx !== 'number' || ctrl.widthPx < 44 || ctrl.heightPx < 44)
    .map((ctrl) => `${ctrl.id} (${ctrl.widthPx}x${ctrl.heightPx}px)`);

  if (undersizedControls.length > 0) {
    violations.push({
      code: 'MWEB-TOUCH-TARGET',
      guideline: 'Mobile Touch Target Minimum (44x44 CSS px)',
      severity: 'high',
      message: `Interactive controls smaller than 44x44px: ${undersizedControls.join(', ')}.`
    });
  }

  // MWEB-IOS-FONT-ZOOM: All text inputs >= 16px to prevent iOS Safari auto-zoom on focus
  const textInputs = Array.isArray(audit.textInputs) ? audit.textInputs : [];
  const zoomInputs = textInputs
    .filter((input) => typeof input.fontSizePx !== 'number' || input.fontSizePx < 16)
    .map((input) => `${input.id} (${input.fontSizePx}px)`);

  if (zoomInputs.length > 0) {
    violations.push({
      code: 'MWEB-IOS-FONT-ZOOM',
      guideline: 'iOS Safari Input Auto-Zoom Prevention (>= 16px)',
      severity: 'medium',
      message: `Text inputs below 16px trigger unwanted iOS Safari auto-zoom on focus: ${zoomInputs.join(', ')}.`
    });
  }

  // MWEB-DYNAMIC-VIEWPORT: Avoid unsafe 100vh (must use dvh / svh for dynamic browser chrome)
  if (audit.usesUnsafe100vh !== false) {
    violations.push({
      code: 'MWEB-DYNAMIC-VIEWPORT',
      guideline: 'Dynamic Mobile Viewport Units (dvh/svh vs 100vh)',
      severity: 'high',
      message: 'Unsafe 100vh layout detected; use dvh/svh to prevent bottom CTAs being hidden behind mobile browser address bars.'
    });
  }

  // MWEB-HORIZONTAL-OVERFLOW: Zero horizontal overflow across mandatory breakpoints (320, 375, 768, 1024)
  const requiredBreakpoints = [320, 375, 768, 1024];
  const viewports = Array.isArray(audit.viewports) ? audit.viewports : [];
  const viewportMap = new Map(viewports.map((vp) => [vp.widthPx, vp]));
  const overflowIssues = [];

  for (const bp of requiredBreakpoints) {
    if (!viewportMap.has(bp)) {
      overflowIssues.push(`${bp}px (missing audit measurement)`);
    }
  }
  for (const vp of viewports) {
    if (typeof vp.horizontalOverflowPx !== 'number' || vp.horizontalOverflowPx !== 0) {
      overflowIssues.push(`${vp.widthPx}px (overflow: ${vp.horizontalOverflowPx}px)`);
    }
  }
  if (overflowIssues.length > 0) {
    violations.push({
      code: 'MWEB-HORIZONTAL-OVERFLOW',
      guideline: 'WCAG 1.4.10 Reflow & Zero Horizontal Overflow (320/375/768/1024px)',
      severity: 'blocker',
      message: `Viewport overflow or missing breakpoint audit: ${overflowIssues.join(', ')}.`
    });
  }

  // MWEB-STATE-ON-ROTATION: Preserve form input state across portrait <-> landscape orientation changes
  if (audit.preservesFormStateOnRotation !== true) {
    violations.push({
      code: 'MWEB-STATE-ON-ROTATION',
      guideline: 'Orientation Change Form State Preservation',
      severity: 'high',
      message: 'User form state is lost when rotating between portrait and landscape orientations.'
    });
  }

  // MWEB-CONTRAST-WCAG: Minimum contrast ratio >= 4.5:1 (WCAG 2.1 AA normal text)
  if (typeof audit.minContrastRatio !== 'number' || audit.minContrastRatio < 4.5) {
    violations.push({
      code: 'MWEB-CONTRAST-WCAG',
      guideline: 'WCAG 2.1 Level AA Color Contrast (>= 4.5:1)',
      severity: 'high',
      message: `Minimum text contrast ratio (${audit.minContrastRatio}:1) is below the WCAG AA 4.5:1 threshold.`
    });
  }

  return {
    passed: violations.length === 0,
    violations
  };
}
