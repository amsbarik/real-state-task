export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export class Logger {
  private static formatMessage(level: LogLevel, message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const payload = data ? ` | Data: ${JSON.stringify(data)}` : '';
    return `[${timestamp}] [${level}] ${message}${payload}`;
  }

  static info(message: string, data?: any) {
    console.info(this.formatMessage(LogLevel.INFO, message, data));
  }

  static warn(message: string, data?: any) {
    console.warn(this.formatMessage(LogLevel.WARN, message, data));
  }

  static error(message: string, error?: any) {
    console.error(this.formatMessage(LogLevel.ERROR, message, error));
  }
}