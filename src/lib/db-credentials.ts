// Database access credentials
// Change these values to secure your database access

export const DB_CREDENTIALS = {
  username: 'rimu_admin',
  password: 'RimuDB@2024Secure!',
};

export function verifyDbCredentials(username: string, password: string): boolean {
  return username === DB_CREDENTIALS.username && password === DB_CREDENTIALS.password;
}
