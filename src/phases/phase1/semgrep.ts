import { execAsync } from '../../utils/exec'
import path from 'path'
import type { Finding } from '../../types'

const RULES_DIR = path.join(__dirname, '../../../rules/semgrep')

const RULE_TO_VULN: Record<string, string> = {
  'auth.jwt-no-verification':              'V13',
  'auth.hardcoded-credentials':            'V02',
  'auth.service-key-hardcoded':            'V05',
  'auth.auth-bypass-patterns':             'V06',
  'auth.session-fixation':                 'V07',
  'auth.weak-password-policy':             'V15',

  'injection.sql-injection-raw-query':     'V04',
  'injection.nosql-operator-injection':    'V22',
  'injection.command-injection-exec':      'V08',
  'injection.xss-unescaped-output':        'V17',

  'access-control.cors-wildcard':          'V16',
  'access-control.csrf-missing-token':     'V19',
  'access-control.missing-auth-middleware':'V09',

  'headers.missing-csp':                   'V14',
  'headers.missing-hsts':                  'V14',
  'headers.missing-x-frame-options':       'V27',
  'headers.clickjacking-frame-ancestors':  'V27',

  'cookies.cookie-missing-httponly':       'V25',
  'cookies.cookie-missing-secure':         'V25',
  'cookies.cookie-missing-samesite':       'V25',

  'data.source-map-production':            'V24',
  'data.mixed-content-http':               'V28',
  'data.stack-trace-in-response':          'V29',
  'data.verbose-error-message':            'V26',
  'data.sensitive-fields-logged':          'V10',
  'data.response-over-exposure':           'V10',

  'vibe-specific.stripe-webhook-no-verify':    'V09',
  'vibe-specific.supabase-rls-disabled':       'V01',
  'vibe-specific.firebase-test-mode':          'V03',
  'vibe-specific.firebase-rules-bypass':       'V12',
  'vibe-specific.vercel-env-in-client':        'V02',
  'vibe-specific.nextjs-api-no-auth':          'V09',
  'vibe-specific.prisma-raw-query-injection':  'V04',
  'vibe-specific.clerk-middleware-missing':    'V06',
  'vibe-specific.api-no-input-validation':     'V23',
}

export async function runSemgrep(
  scanPath: string,
  opts: { excludePaths: string[]; framework: string | null }
): Promise<Finding[]> {
  const excludeArgs = opts.excludePaths.map(p => `--exclude="${p}"`).join(' ')

  const { stdout } = await execAsync(
    `semgrep --config "${RULES_DIR}" --json ${excludeArgs} "${scanPath}" 2>/dev/null || true`,
    { timeout: 120000 }
  )

  if (!stdout.trim()) return []

  let semgrepOutput: any
  try {
    semgrepOutput = JSON.parse(stdout)
  } catch {
    return []
  }

  return (semgrepOutput.results ?? []).map((r: any): Finding => {
    const ruleId = r.check_id?.split('.').slice(-2).join('.') ?? r.check_id
    return {
      id: `SG-${r.check_id}-${r.path}-${r.start.line}`,
      tool: 'semgrep',
      severity: mapSemgrepSeverity(r.extra?.severity ?? r.severity),
      title: r.extra?.message ?? r.check_id,
      file: path.relative(scanPath, r.path),
      line: r.start.line,
      category: r.check_id?.split('.')[1] ?? 'other',
      vulnId: RULE_TO_VULN[ruleId] ?? 'V23',
      description: r.extra?.message ?? '',
      codeSnippet: r.extra?.lines,
      rawDetails: r,
    }
  })
}

function mapSemgrepSeverity(s: string): string {
  switch (s?.toUpperCase()) {
    case 'ERROR':   return 'CRITICAL'
    case 'WARNING': return 'HIGH'
    case 'INFO':    return 'MEDIUM'
    default:        return 'LOW'
  }
}
