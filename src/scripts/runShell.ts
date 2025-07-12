import { asyncRunCommand } from '../util';
import { question } from 'readline-sync';

(async function () {
  const command = question('Please input your command:');

  const args = command.trim().split(/\s+/);
  if (args.length === 0) {
    console.error('命令输入为空');
    return;
  }

  try {
    const result = await asyncRunCommand(args[0], args.slice(1), {
      env: { ...process.env },
      shell: '/bin/bash',
      timeout: 60000,
      killSignal: 'SIGKILL', // 强制终止
    });
    console.log(`命令执行结果：\n${result}`);
  } catch (error) {
    console.error(`命令执行异常，错误信息:${error instanceof Error ? error.message : error}`);
  }
})();
