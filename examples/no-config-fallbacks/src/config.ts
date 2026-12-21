function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);

  return value;
}

export const config = {
  apiUrl: required("API_URL"),
  pageSize: Number(process.env.PAGE_SIZE ?? 50),
};
