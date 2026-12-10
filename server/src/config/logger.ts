type Severity = 'INFO' | 'WARNING' | 'ERROR' | 'DEBUG';

function writeLog(severity: Severity, message: string, context?: Record<string, unknown>) {
  const entry = {
    severity,
    message,
    timestamp: new Date().toISOString(),
    service: 'traceback-ai-api',
    ...(context ? { context } : {}),
  };
  const line = JSON.stringify(entry);
  if (severity === 'ERROR') {
    console.error(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (msg: string, ctx?: Record<string, unknown>) => writeLog('INFO', msg, ctx),
  warn: (msg: string, ctx?: Record<string, unknown>) => writeLog('WARNING', msg, ctx),
  error: (msg: string, ctx?: Record<string, unknown>) => writeLog('ERROR', msg, ctx),
  debug: (msg: string, ctx?: Record<string, unknown>) => writeLog('DEBUG', msg, ctx),
};
