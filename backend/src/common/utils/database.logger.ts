import { Logger as NestLogger } from '@nestjs/common';
import { Logger as TypeORMLogger, LoggerOptions } from 'typeorm';

export class DatabaseLogger implements TypeORMLogger {
  private readonly logger = new NestLogger('TypeORM');

  logQuery(query: string, parameters?: any[], queryRunner?: any) {
    if (process.env.NODE_ENV === 'development') {
      this.logger.debug(`Query: ${query} ${this.formatParameters(parameters)}`);
    }
  }

  logQueryError(
    error: string | Error,
    query: string,
    parameters?: any[],
    queryRunner?: any,
  ) {
    this.logger.error(
      `Query Error: ${error} - Query: ${query} ${this.formatParameters(parameters)}`,
    );
  }

  logQuerySlow(
    time: number,
    query: string,
    parameters?: any[],
    queryRunner?: any,
  ) {
    this.logger.warn(
      `Slow Query (${time}ms): ${query} ${this.formatParameters(parameters)}`,
    );
  }

  logSchemaBuild(message: string, queryRunner?: any) {
    if (process.env.NODE_ENV === 'development') {
      this.logger.debug(`Schema Build: ${message}`);
    }
  }

  logMigration(message: string, queryRunner?: any) {
    this.logger.log(`Migration: ${message}`);
  }

  log(level: 'log' | 'info' | 'warn', message: any, queryRunner?: any) {
    switch (level) {
      case 'log':
        if (process.env.NODE_ENV === 'development') {
          this.logger.log(message);
        }
        break;
      case 'info':
        this.logger.log(`INFO: ${message}`);
        break;
      case 'warn':
        this.logger.warn(message);
        break;
    }
  }

  private formatParameters(parameters?: any[]): string {
    if (!parameters || parameters.length === 0) {
      return '';
    }
    return `Parameters: ${JSON.stringify(parameters)}`;
  }
}