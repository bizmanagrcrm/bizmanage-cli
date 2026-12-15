import axios from 'axios';
import { Argument, Command } from 'commander';
import { createInterface } from 'node:readline/promises';
import { AuthService } from '../services/auth.js';
import { ApiService, DeletableCustomizationType } from '../services/api.js';

interface DeleteOptions {
  alias: string;
  dryRun?: boolean;
}

export const deleteCommand = new Command('delete')
  .description('Move a page, backend script, report, or custom action to the BizManage Recycle Bin')
  .addArgument(new Argument('<type>', 'Customization type').choices(['page', 'script', 'report', 'action']))
  .argument('<name>', 'Exact page URL slug, script name, report internal name, or table:action')
  .requiredOption('-a, --alias <alias>', 'Authentication alias for the target instance')
  .option('--dry-run', 'Preview the target and impact without deleting')
  .action(async (type: DeletableCustomizationType, name: string, options: DeleteOptions) => {
    try {
      const config = await new AuthService().getConfig(options.alias);
      if (!config) {
        throw new Error(`No configuration found for alias "${options.alias}". Run "bizmanage login" first.`);
      }

      const api = new ApiService(config);
      const target = await api.findDeleteTarget(type, name);
      console.log(`Instance: ${options.alias} (${config.instanceUrl})`);
      console.log(`Target: ${type} "${target.name}" (ID ${target.id})`);
      if (target.label && target.label !== target.name) {
        console.log(`Name: ${target.label}`);
      }
      const impact = {
        page: 'Move all versions at this URL to the Recycle Bin.',
        script: 'Deactivate the script, stop its scheduled jobs, and move it to the Recycle Bin.',
        report: 'Move the report to the Recycle Bin and make it unavailable to run.',
        action: 'Move the custom action to the Recycle Bin. Deleting an action group detaches its children.'
      };
      console.log(`Impact: ${impact[type]}`);
      if (type === 'report' || type === 'script') {
        console.log('Warning: This API can delete a customization created by another user when your API account is an administrator.');
      }

      if (options.dryRun) {
        console.log('Dry run. No deletion was requested.');
        return;
      }
      if (!process.stdin.isTTY || !process.stdout.isTTY) {
        throw new Error('Deletion requires an interactive terminal. Use --dry-run to preview.');
      }

      // Let the Windows console edit the line without readline moving the cursor.
      const prompt = createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: process.platform !== 'win32' || typeof process.stdin.setRawMode !== 'function'
      });
      const controller = new AbortController();
      const cancel = () => controller.abort();
      process.once('SIGINT', cancel);
      prompt.once('SIGINT', cancel);
      let answer = '';
      try {
        answer = await prompt.question('Proceed with deletion? Type yes and press Enter [default: No]: ', {
          signal: controller.signal
        });
      } catch (error) {
        if (!controller.signal.aborted) throw error;
        console.log();
      } finally {
        process.removeListener('SIGINT', cancel);
        prompt.close();
      }
      if (answer.toLowerCase() !== 'yes') {
        console.log('Deletion cancelled.');
        return;
      }

      const current = await api.findDeleteTarget(type, name);
      if (current.id !== target.id) {
        throw new Error('The target changed after the preview. Run the command again.');
      }
      await api.deleteCustomization(type, target.id);
      console.log(`Moved ${type} "${target.name}" to the Recycle Bin.`);
    } catch (error) {
      const detail = axios.isAxiosError(error)
        ? error.response?.data?.message || error.response?.data?.error || error.message
        : error instanceof Error ? error.message : String(error);
      console.error(`Delete failed: ${detail}`);
      process.exitCode = 1;
    }
  });
