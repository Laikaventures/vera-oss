import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

export function getSslConfig(): { rejectUnauthorized: boolean } | false {
  const sslEnabled = process.env.DB_SSL === 'true';
  const rejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false';
  if (sslEnabled && !rejectUnauthorized) {
    console.warn(
      'WARNING: DB_SSL_REJECT_UNAUTHORIZED is false — PostgreSQL SSL certificate validation is disabled. ' +
      'This exposes the database connection to MITM attacks. Set DB_SSL_REJECT_UNAUTHORIZED=true ' +
      'or provide a CA bundle via PGSSLROOTCERT.',
    );
  }
  return sslEnabled ? { rejectUnauthorized } : false;
}

export const getDatabaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: configService.get('DB_HOST', 'localhost'),
  port: configService.get<number>('DB_PORT', 5432),
  username: configService.get('DB_USERNAME', 'postgres'),
  password: configService.get('DB_PASSWORD', 'postgres'),
  database: configService.get('DB_NAME', 'vera'),
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  synchronize: false,
  ssl: getSslConfig(),
});
