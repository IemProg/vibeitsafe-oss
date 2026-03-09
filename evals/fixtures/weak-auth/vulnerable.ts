import crypto from 'crypto'
export function hashPassword(password: string) {
  return crypto.createHash('md5').update(password).digest('hex')
}
export function verifyPassword(input: string, stored: string) {
  return hashPassword(input) === stored
}
