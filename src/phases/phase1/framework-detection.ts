import fs from 'fs'
import path from 'path'

export async function detectFramework(scanPath: string): Promise<string | null> {
  const pkgPath = path.join(scanPath, 'package.json')
  if (!fs.existsSync(pkgPath)) {
    // Check for Python frameworks
    const requirementsPath = path.join(scanPath, 'requirements.txt')
    if (fs.existsSync(requirementsPath)) {
      const reqs = fs.readFileSync(requirementsPath, 'utf-8')
      if (reqs.includes('fastapi'))  return 'FastAPI'
      if (reqs.includes('django'))   return 'Django'
      if (reqs.includes('flask'))    return 'Flask'
    }
    return null
  }

  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'))
    const deps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
    }

    if (deps['next'])        return 'Next.js'
    if (deps['nuxt'])        return 'Nuxt.js'
    if (deps['@remix-run/node']) return 'Remix'
    if (deps['express'])     return 'Express'
    if (deps['fastify'])     return 'Fastify'
    if (deps['hono'])        return 'Hono'
  } catch {
    // Invalid package.json
  }

  return null
}
