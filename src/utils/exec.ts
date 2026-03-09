import { exec } from 'child_process'

export function execAsync(
  command: string,
  opts: { timeout?: number; cwd?: string } = {}
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    exec(
      command,
      {
        timeout: opts.timeout ?? 60000,
        maxBuffer: 10 * 1024 * 1024,
        cwd: opts.cwd,
      },
      (error, stdout, stderr) => {
        if (error && !stdout) {
          reject(error)
        } else {
          resolve({ stdout: stdout ?? '', stderr: stderr ?? '' })
        }
      }
    )
  })
}
