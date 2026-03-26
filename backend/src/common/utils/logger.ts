import { ConsoleLogger, LoggerService } from '@nestjs/common';

export class Logger extends ConsoleLogger implements LoggerService {
  log(message: any, context?: string) {
    const formattedMessage = this.formatMessage('INFO', message, context);
    super.log(formattedMessage);
  }

  error(message: any, trace?: string, context?: string) {
    const formattedMessage = this.formatMessage('ERROR', message, context, trace);
    super.error(formattedMessage);
  }

  warn(message: any, context?: string) {
    const formattedMessage = this.formatMessage('WARN', message, context);
    super.warn(formattedMessage);
  }

  debug(message: any, context?: string) {
    const formattedMessage = this.formatMessage('DEBUG', message, context);
    super.debug(formattedMessage);
  }

  verbose(message: any, context?: string) {
    const formattedMessage = this.formatMessage('VERBOSE', message, context);
    super.verbose(formattedMessage);
  }

  private formatMessage(level: string, message: any, context?: string, trace?: string): string {
    const timestamp = new Date().toISOString();
    const pid = process.pid;
    const contextStr = context ? `[${context}] ` : '';

    // 如果是对象，格式化为JSON字符串
    let messageStr: string;
    if (typeof message === 'object' && message !== null) {
      try {
        // 为结构化日志添加额外字段
        const logObject = {
          timestamp,
          pid,
          level,
          context: context || 'App',
          ...message,
        };

        // 根据环境决定输出格式
        const isProduction = process.env.NODE_ENV === 'production';

        if (isProduction) {
          // 生产环境使用JSON格式
          messageStr = JSON.stringify(logObject);
        } else {
          // 开发环境使用易读格式
          messageStr = `${timestamp} ${pid} ${level} ${contextStr}`;

          // 提取主要消息
          if (message.message) {
            messageStr += message.message;
          } else if (message.errorMessage) {
            messageStr += message.errorMessage;
          }

          // 添加其他重要字段
          if (message.url && message.method) {
            messageStr += ` | ${message.method} ${message.url}`;
          }

          if (message.statusCode) {
            messageStr += ` | Status: ${message.statusCode}`;
          }

          if (message.userId && message.userId !== 'anonymous') {
            messageStr += ` | User: ${message.userId}`;
          }
        }
      } catch (error) {
        messageStr = `${timestamp} ${pid} ${level} ${contextStr}${String(message)}`;
      }
    } else {
      messageStr = `${timestamp} ${pid} ${level} ${contextStr}${message}`;
    }

    // 如果有堆栈跟踪，添加到消息中
    if (trace && !messageStr.includes(trace)) {
      messageStr += `\n${trace}`;
    }

    return messageStr;
  }

  // 支持结构化日志的方法
  logStructured(data: Record<string, any>, context?: string) {
    this.log({ ...data, _type: 'structured' }, context);
  }

  errorStructured(data: Record<string, any>, trace?: string, context?: string) {
    this.error({ ...data, _type: 'structured' }, trace, context);
  }

  warnStructured(data: Record<string, any>, context?: string) {
    this.warn({ ...data, _type: 'structured' }, context);
  }
}