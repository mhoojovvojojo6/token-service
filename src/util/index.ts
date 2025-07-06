import { randomUUID } from 'crypto';
import { spawn, SpawnOptionsWithoutStdio } from 'child_process';

/**
 * 获取当前日期字符串（格式：YYYYMMDD）
 * @returns 格式化的日期字符串
 */
export function getCurrentDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

/**
 * 生成无短横线的 UUID v4
 * @returns 紧凑格式的 UUID
 */
export function generateCompactUUID(): string {
  return randomUUID().replace(/-/g, '');
}

/**
 * 执行命令行
 */
export async function asyncRunCommand(command: string, args?: readonly string[], options?: SpawnOptionsWithoutStdio) {
  return new Promise<string>((resolve, reject) => {
    const cmd = spawn(command, args, options);

    let stdout = '';
    let stderr = '';

    // 监听标准输出
    cmd.stdout.on('data', (data) => {
      const output = data.toString();
      stdout += output;
    });

    // 监听错误输出
    cmd.stderr.on('data', (data) => {
      const error = data.toString();
      stderr += error;
    });

    // 监听命令结束
    cmd.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`命令执行失败，退出码: ${code}, 错误: ${stderr}`));
        return;
      }
      resolve(stdout);
    });

    // 监听错误事件
    cmd.on('error', (err) => {
      reject(new Error(`执行命令时出错: ${err.message}`));
    });
  });
}
