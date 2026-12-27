export function mysqlUrl(env: Record<string, string | undefined>): string | undefined;
export function postgresUrl(env: Record<string, string | undefined>): { name: string; value: string } | null;
