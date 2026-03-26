import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection } from '@nestjs/typeorm';
import { Connection, EntityManager } from 'typeorm';

@Injectable()
export class DatabaseService {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  /**
   * 获取数据库连接
   */
  getConnection(): Connection {
    return this.connection;
  }

  /**
   * 获取实体管理器
   */
  getManager(): EntityManager {
    return this.connection.manager;
  }

  /**
   * 检查数据库连接
   */
  async checkConnection(): Promise<boolean> {
    try {
      await this.connection.query('SELECT 1');
      return true;
    } catch (error) {
      this.logger.error('Database connection check failed:', error);
      return false;
    }
  }

  /**
   * 获取数据库统计信息
   */
  async getStats(): Promise<{
    connectionCount: number;
    queryCount: number;
    uptime: number;
  }> {
    const [result] = await this.connection.query(
      'SELECT COUNT(*) as connection_count FROM pg_stat_activity WHERE datname = current_database()',
    );

    return {
      connectionCount: parseInt(result.connection_count, 10),
      queryCount: 0, // 可以从监控系统获取
      uptime: 0, // 可以从监控系统获取
    };
  }

  /**
   * 执行原生SQL查询
   */
  async query<T = any>(sql: string, parameters?: any[]): Promise<T> {
    return this.connection.query(sql, parameters);
  }

  /**
   * 执行事务
   */
  async transaction<T>(
    runInTransaction: (entityManager: EntityManager) => Promise<T>,
  ): Promise<T> {
    return this.connection.transaction(runInTransaction);
  }

  /**
   * 清除所有表数据（仅用于测试环境）
   */
  async clearDatabase(): Promise<void> {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('clearDatabase can only be used in test environment');
    }

    this.logger.warn('Clearing all database tables...');

    const tables = await this.connection.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      AND tablename NOT IN ('migrations')
    `);

    for (const table of tables) {
      await this.connection.query(`TRUNCATE TABLE "${table.tablename}" CASCADE`);
      this.logger.log(`Truncated table: ${table.tablename}`);
    }
  }
}