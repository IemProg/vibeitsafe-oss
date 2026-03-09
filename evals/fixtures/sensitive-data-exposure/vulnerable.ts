export async function getUser(id: string) {
  const user = await db.users.findUnique({ where: { id } })
  console.log('User fetched:', user.password, user.token)
  return user
}
